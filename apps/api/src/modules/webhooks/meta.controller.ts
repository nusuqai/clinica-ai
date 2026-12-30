import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Logger,
  NotFoundException,
  Param,
  Post,
  Query,
  Res,
} from "@nestjs/common";
import type { Response } from "express";
import {
  getWebhookConfigByToken,
  recordOfficialPhone,
} from "@clinica/core/lib/meta/whatsapp-config";
import {
  extractDisplayPhoneNumber,
  extractPhoneNumberId,
  parseWebhookPayload,
} from "@clinica/core/lib/meta/whatsapp-inbound";
import { parseMetaStatuses, parseMetaUserPreferences } from "@clinica/core/lib/whatsapp/status";
import { Public } from "../auth/access.decorators";
import { QueuesService } from "../../core/queue/queues.service";
import { enqueue } from "./enqueue";

/**
 * WhatsApp Cloud API webhook (Meta official). Every clinic runs its own Meta app and
 * has its OWN callback URL. The unguessable token at its end says which clinic it is
 * and is the only protection, because we don't collect the app secrets that
 * `X-Hub-Signature-256` needs. It is a secret: never log it.
 */
@Controller("meta/whatsapp/webhook/:token")
@Public()
export class MetaWebhookController {
  private readonly logger = new Logger("Webhooks");

  constructor(private readonly queues: QueuesService) {}

  /** The handshake when the URL is saved in Meta's dashboard: it must be answered with
   *  the bare challenge as plain text. */
  @Get()
  async verify(
    @Param("token") token: string,
    @Query() query: Record<string, unknown>,
    @Res() res: Response
  ) {
    const mode = query["hub.mode"];
    const verifyToken = query["hub.verify_token"];
    const challenge = query["hub.challenge"];
    if (!mode && !verifyToken && !challenge) {
      res.json({ ok: true }); // not a handshake: a browser, a health check
      return;
    }
    const config = await getWebhookConfigByToken(token);
    if (
      !config ||
      mode !== "subscribe" ||
      verifyToken !== config.verifyToken ||
      typeof challenge !== "string" ||
      !challenge
    ) {
      this.logger.warn("Meta verification refused");
      throw new ForbiddenException("Forbidden");
    }
    res.type("text/plain").send(challenge);
  }

  @Post()
  @HttpCode(200)
  async receive(@Param("token") token: string, @Body() body: unknown) {
    const config = await getWebhookConfigByToken(token);
    if (!config) throw new NotFoundException("Not found");
    const { clinicId, configId } = config;
    const payload = (body ?? {}) as Record<string, unknown>;

    // The wrong URL was pasted into some app: its messages are another number's.
    const phoneNumberId = extractPhoneNumberId(payload);
    if (phoneNumberId && phoneNumberId !== config.phoneNumberId) {
      this.logger.warn(`ignored a Meta event for another number (clinic ${clinicId})`);
      return { ok: true };
    }

    // Meta sends the number's own phone with every event; linking and the number
    // picker need it.
    const displayPhone = extractDisplayPhoneNumber(payload);
    if (displayPhone && displayPhone !== config.phone) {
      await recordOfficialPhone(configId, displayPhone).catch((e) =>
        this.logger.error(`could not store a number's phone: ${e instanceof Error ? e.message : e}`)
      );
    }

    const number = { clinicId, configId };
    return enqueue(this.queues, [
      ...parseMetaStatuses(payload).map((update) => ({
        ...number,
        kind: "status" as const,
        update,
      })),
      ...parseMetaUserPreferences(payload).map(({ phone, value }) => ({
        ...number,
        kind: "preference" as const,
        phone,
        stop: value === "stop",
      })),
      ...parseWebhookPayload(payload).map((envelope) => ({
        ...number,
        kind: "patient" as const,
        envelope,
      })),
    ]);
  }
}
