import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import type { Response } from "express";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import {
  loadInboxChanges,
  realtimeEventFor,
  realtimeViewer,
  refreshRealtimeViewer,
  type InboxChange,
  type RealtimeViewer,
} from "@clinica/core/server/services/realtime";
import { ChangeListener } from "./change-listener";

/** Collect changes briefly, so a burst costs one set of queries. */
const BATCH_MS = 25;
/** More than this at once in one clinic (a WhatsApp history import): tell its
 *  screens to refetch once instead of streaming every row. */
const MAX_CHANGES_PER_CLINIC = 200;
/** Must stay under the web app's 60s watchdog and Next's 30s proxy timeout. */
const PING_MS = 20_000;
/** How long someone who lost access can still be connected. */
const ACCESS_CHECK_MS = 60_000;
/** Streams end after this and reconnect through the guard, which re-checks the
 *  session itself. Spread out, so they don't all come back at once. */
const MAX_AGE_MS = 30 * 60_000;
/** Bytes waiting for a client that stopped reading. */
const MAX_BUFFERED = 1024 * 1024;
const MAX_STREAMS_PER_USER = 20;

interface Stream {
  res: Response;
  viewer: RealtimeViewer;
  clinicSlug: string;
  expires: NodeJS.Timeout;
}

@Injectable()
export class RealtimeService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger("Realtime");
  private readonly streams = new Set<Stream>();
  private pending: InboxChange[] = [];
  private flushing = false;
  private timers: NodeJS.Timeout[] = [];

  constructor(private readonly changes: ChangeListener) {
    changes.listen({
      onChange: (change) => this.enqueue(change),
      onGap: () => this.resync(),
    });
  }

  onApplicationBootstrap() {
    this.timers = [
      setInterval(() => this.streams.forEach((s) => this.send(s, "ping")), PING_MS),
      setInterval(() => void this.recheckAccess(), ACCESS_CHECK_MS),
    ];
  }

  /** End every stream, or the server would wait for them forever on shutdown. */
  onModuleDestroy() {
    this.timers.forEach(clearInterval);
    this.streams.forEach((s) => this.close(s));
  }

  async open(res: Response, ctx: ClinicContext) {
    const viewer = await realtimeViewer(ctx);
    if (res.destroyed) return;

    const own = [...this.streams].filter((s) => s.viewer.userId === viewer.userId);
    if (own.length >= MAX_STREAMS_PER_USER) this.close(own[0]);

    res.status(200).set({
      "Content-Type": "text/event-stream; charset=utf-8",
      // no-transform: compression would hold events back until a buffer fills.
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders();

    const age = MAX_AGE_MS * (0.8 + Math.random() * 0.4);
    const stream: Stream = {
      res,
      viewer,
      clinicSlug: ctx.clinic.slug,
      expires: setTimeout(() => this.close(stream), age),
    };
    this.streams.add(stream);
    res.on("close", () => this.forget(stream));
    // A client dropping mid-write is normal; "close" follows and cleans up.
    res.on("error", () => {});
    this.send(stream, "ready");
  }

  // ─── Changes ────────────────────────────────────────────────────────────────

  private enqueue(change: InboxChange) {
    if (!this.watched(change.clinicId)) return;
    this.pending.push(change);
    if (this.flushing) return;
    this.flushing = true;
    setTimeout(() => void this.flush(), BATCH_MS);
  }

  /** One batch at a time, so events keep the order they were committed in. */
  private async flush() {
    while (this.pending.length > 0) {
      const batch = this.pending;
      this.pending = [];

      const perClinic = new Map<string, number>();
      for (const c of batch) perClinic.set(c.clinicId, (perClinic.get(c.clinicId) ?? 0) + 1);
      const flooded = (clinicId: string) => perClinic.get(clinicId)! > MAX_CHANGES_PER_CLINIC;

      try {
        const loaded = await loadInboxChanges(batch.filter((c) => !flooded(c.clinicId)));
        for (const change of loaded) {
          for (const stream of this.streams) {
            const event = realtimeEventFor(stream.viewer, change);
            if (event) this.send(stream, "message", event);
          }
        }
        for (const clinicId of perClinic.keys()) if (flooded(clinicId)) this.resync(clinicId);
      } catch (e) {
        this.logger.error(`could not load changes: ${e instanceof Error ? e.message : e}`);
        for (const clinicId of perClinic.keys()) this.resync(clinicId);
      }
    }
    this.flushing = false;
  }

  private watched(clinicId: string): boolean {
    for (const s of this.streams) if (s.viewer.clinicId === clinicId) return true;
    return false;
  }

  /** Changes were missed: have the screens (of one clinic, or all) refetch. */
  private resync(clinicId?: string) {
    for (const s of this.streams) {
      if (!clinicId || s.viewer.clinicId === clinicId) this.send(s, "resync");
    }
  }

  // ─── Streams ────────────────────────────────────────────────────────────────

  private async recheckAccess() {
    const seen = new Map<string, RealtimeViewer | null>();
    for (const stream of [...this.streams]) {
      const { userId, clinicId } = stream.viewer;
      const key = `${userId}:${clinicId}`;
      try {
        if (!seen.has(key)) seen.set(key, await refreshRealtimeViewer(userId, stream.clinicSlug));
      } catch (e) {
        // Couldn't check (database blip): keep what we knew, try next minute.
        this.logger.warn(`access check failed: ${e instanceof Error ? e.message : e}`);
        return;
      }
      const viewer = seen.get(key);
      if (viewer) stream.viewer = viewer;
      else this.close(stream);
    }
  }

  private send(stream: Stream, name: "ready" | "ping" | "resync" | "message", data?: unknown) {
    const { res } = stream;
    if (res.writableEnded || res.destroyed) return;
    const event = name === "message" ? "" : `event: ${name}\n`;
    res.write(`${event}data: ${JSON.stringify(data ?? null)}\n\n`);
    // It reconnects and refetches, which beats holding its backlog in memory.
    if (res.writableLength > MAX_BUFFERED) res.destroy();
  }

  private close(stream: Stream) {
    this.forget(stream);
    stream.res.end();
  }

  private forget(stream: Stream) {
    clearTimeout(stream.expires);
    this.streams.delete(stream);
  }
}
