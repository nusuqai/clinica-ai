import { Body, Controller, HttpCode, Logger, NotFoundException, Param, Post } from "@nestjs/common";
import { getEvolutionConfigByToken } from "@clinica/core/lib/evolution/config";
import { evolutionEventName, parseEvolutionMessages } from "@clinica/core/lib/evolution/inbound";
import { parseEvolutionStatuses } from "@clinica/core/lib/whatsapp/status";
import { Public } from "../auth/access.decorators";
import { QueuesService } from "../../core/queue/queues.service";
import { enqueue } from "./enqueue";

/**
 * Evolution API webhook (unofficial WhatsApp). Each linked number's instance posts to
 * its own URL; as with Meta, the token at its end identifies it and is a secret.
 */
@Controller("evolution/webhook/:token")
@Public()
export class EvolutionWebhookController {
  private readonly logger = new Logger("Webhooks");

  constructor(private readonly queues: QueuesService) {}

  @Post()
  @HttpCode(200)
  async receive(@Param("token") token: string, @Body() body: unknown) {
    const config = await getEvolutionConfigByToken(token);
    if (!config) throw new NotFoundException("Not found");
    const { clinicId, configId, instanceName } = config;
    const payload = (body ?? {}) as Record<string, unknown>;

    if (payload.instance !== instanceName) {
      this.logger.warn(`ignored an Evolution event of another instance (clinic ${clinicId})`);
      return { ok: true };
    }

    const event = evolutionEventName(payload);
    if (event === "connection_update") {
      const state = (payload.data as { state?: string } | undefined)?.state;
      this.logger.log(`number ${configId} (clinic ${clinicId}) is now ${state}`);
      const kind = state === "open" ? "linked" : state === "close" ? "unlinked" : null;
      return enqueue(this.queues, kind ? [{ kind, clinicId, configId }] : []);
    }
    if (event === "messages_update") {
      const updates = parseEvolutionStatuses(payload);
      return enqueue(
        this.queues,
        updates.map((update) => ({ kind: "status", clinicId, configId, update }))
      );
    }

    return enqueue(
      this.queues,
      parseEvolutionMessages(payload).map((record) =>
        record.fromMe
          ? { kind: "phone", clinicId, configId, record }
          : {
              kind: "patient",
              clinicId,
              configId,
              envelope: record.envelope,
              lidStripped: record.lidStripped,
            }
      )
    );
  }
}
