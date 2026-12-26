import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import { Client } from "pg";
import {
  INBOX_CHANNEL,
  parseInboxChange,
  type InboxChange,
} from "@clinica/core/server/services/realtime";

const HEARTBEAT_MS = 30_000;
const MAX_BACKOFF_MS = 30_000;

export interface ChangeHandlers {
  onChange(change: InboxChange): void;
  /** Listening again after an outage: notifications sent meanwhile are lost. */
  onGap(): void;
}

/**
 * Holds the one connection that LISTENs to Postgres, and gets it back when it
 * drops. Uses DIRECT_URL: LISTEN belongs to a session, so it does nothing through
 * a transaction pooler (port 6543 on Supabase, PgBouncer elsewhere).
 */
@Injectable()
export class ChangeListener implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger("Realtime");
  private handlers: ChangeHandlers | null = null;
  private client: Client | null = null;
  private timer: NodeJS.Timeout | null = null;
  private failures = 0;
  private hasListened = false;
  private stopped = false;

  listen(handlers: ChangeHandlers) {
    this.handlers = handlers;
  }

  /** Doesn't wait: the API still serves everything else with this one down. */
  onApplicationBootstrap() {
    void this.connect();
  }

  async onModuleDestroy() {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    const client = this.client;
    this.client = null;
    await client?.end().catch(() => {});
  }

  private async connect() {
    const client = new Client({
      ...connectionOptions(process.env.DIRECT_URL!),
      application_name: "clinica-api-realtime",
      keepAlive: true,
      connectionTimeoutMillis: 10_000,
      query_timeout: 10_000,
    });
    this.client = client;

    // `error` and `end` can both fire for one failure; react to the first.
    let lost = false;
    const onLost = (reason: string) => {
      if (lost || this.stopped) return;
      lost = true;
      if (this.timer) clearTimeout(this.timer);
      client.end().catch(() => {});
      const delay = Math.min(1000 * 2 ** this.failures++, MAX_BACKOFF_MS);
      this.logger.warn(`not listening (${reason}), retrying in ${delay}ms`);
      this.timer = setTimeout(() => void this.connect(), delay);
    };
    client.on("error", (e) => onLost(e.message));
    client.on("end", () => onLost("connection ended"));
    client.on("notification", ({ payload }) => {
      const change = parseInboxChange(payload);
      if (change) this.handlers?.onChange(change);
      else this.logger.warn("ignored a malformed notification");
    });

    try {
      await client.connect();
      await client.query(`LISTEN ${INBOX_CHANNEL}`);
    } catch (e) {
      onLost(e instanceof Error ? e.message : String(e));
      return;
    }
    if (lost || this.stopped) return;
    this.failures = 0;
    this.logger.log("listening for inbox changes");
    if (this.hasListened) this.handlers?.onGap();
    this.hasListened = true;

    // An idle connection can die without a word (a NAT or failover drops it).
    const beat = () => {
      this.timer = setTimeout(() => {
        client.query("SELECT 1").then(
          () => {
            if (!lost && !this.stopped) beat();
          },
          (e: Error) => onLost(e.message)
        );
      }, HEARTBEAT_MS);
    };
    beat();
  }
}

/**
 * Remote databases get TLS unless the URL says otherwise (`sslmode=…`). The
 * certificate isn't verified, like Prisma's default today: Supabase signs with
 * its own CA. Use `sslmode=verify-full` where the provider has a public one.
 */
function connectionOptions(connectionString: string) {
  const url = new URL(connectionString);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (local || url.searchParams.has("sslmode")) return { connectionString };
  return { connectionString, ssl: { rejectUnauthorized: false } };
}
