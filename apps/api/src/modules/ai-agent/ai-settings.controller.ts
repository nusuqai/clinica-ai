import { Body, Controller, Put } from "@nestjs/common";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import * as Ai from "@clinica/core/server/services/aiCredit";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { enabledSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

const debounceSchema = z.object({
  seconds: z.number(
    `أدخل رقماً بين ${Ai.DEBOUNCE_SECONDS_MIN} و ${Ai.DEBOUNCE_SECONDS_MAX} ثانية.`
  ),
});

const Enabled = () => Body(new ZodPipe(enabledSchema));
type Enabled = z.infer<typeof enabledSchema>;

/** How the clinic's AI agent answers patients. */
@Controller("ai-settings")
@RequirePermission("agent")
export class AiSettingsController {
  /** The agent as a whole, in every conversation. */
  @Put("agent")
  async agent(@Ctx() ctx: ClinicContext, @Enabled() { enabled }: Enabled) {
    await Ai.setClinicAiEnabled(ctx.clinic.id, enabled);
  }

  /** Answering a voice note with speech. */
  @Put("voice-reply")
  async voiceReply(@Ctx() ctx: ClinicContext, @Enabled() { enabled }: Enabled) {
    await Ai.setClinicVoiceReplyEnabled(ctx.clinic.id, enabled);
  }

  /** Reading patients' photos. */
  @Put("image-analysis")
  async imageAnalysis(@Ctx() ctx: ClinicContext, @Enabled() { enabled }: Enabled) {
    await Ai.setClinicImageAnalysisEnabled(ctx.clinic.id, enabled);
  }

  /** Answering a photo that was read, rather than leaving it to the team. */
  @Put("image-auto-reply")
  async imageAutoReply(@Ctx() ctx: ClinicContext, @Enabled() { enabled }: Enabled) {
    await Ai.setClinicImageAutoReplyEnabled(ctx.clinic.id, enabled);
  }

  /** How long to wait after a patient's last message. Answers the value kept, which is
   *  within the allowed range. */
  @Put("debounce")
  async debounce(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(debounceSchema)) body: z.infer<typeof debounceSchema>
  ) {
    return { seconds: await Ai.setClinicDebounceSeconds(ctx.clinic.id, body.seconds) };
  }
}
