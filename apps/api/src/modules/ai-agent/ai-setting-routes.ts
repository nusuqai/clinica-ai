import { Body, Put } from "@nestjs/common";
import { z } from "zod";
import * as Ai from "@clinica/core/server/services/aiCredit";
import { Target, type TargetClinic } from "../auth/target-clinic";
import { enabledSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

const debounceSchema = z.object({
  seconds: z.number(
    `أدخل رقماً بين ${Ai.DEBOUNCE_SECONDS_MIN} و ${Ai.DEBOUNCE_SECONDS_MAX} ثانية.`
  ),
});

const Enabled = () => Body(new ZodPipe(enabledSchema));
type Enabled = z.infer<typeof enabledSchema>;

/** How a clinic's AI agent answers patients: set by the clinic for itself, and by the
 *  platform console for any clinic. */
export abstract class AiSettingRoutes {
  /** The agent as a whole, in every conversation. */
  @Put("agent")
  async agent(@Target() { clinicId }: TargetClinic, @Enabled() { enabled }: Enabled) {
    await Ai.setClinicAiEnabled(clinicId, enabled);
  }

  /** Answering a voice note with speech. */
  @Put("voice-reply")
  async voiceReply(@Target() { clinicId }: TargetClinic, @Enabled() { enabled }: Enabled) {
    await Ai.setClinicVoiceReplyEnabled(clinicId, enabled);
  }

  /** Reading patients' photos. */
  @Put("image-analysis")
  async imageAnalysis(@Target() { clinicId }: TargetClinic, @Enabled() { enabled }: Enabled) {
    await Ai.setClinicImageAnalysisEnabled(clinicId, enabled);
  }

  /** Answering a photo that was read, rather than leaving it to the team. */
  @Put("image-auto-reply")
  async imageAutoReply(@Target() { clinicId }: TargetClinic, @Enabled() { enabled }: Enabled) {
    await Ai.setClinicImageAutoReplyEnabled(clinicId, enabled);
  }

  /** How long to wait after a patient's last message. Answers the value kept, which is
   *  within the allowed range. */
  @Put("debounce")
  async debounce(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(debounceSchema)) body: z.infer<typeof debounceSchema>
  ) {
    return { seconds: await Ai.setClinicDebounceSeconds(clinicId, body.seconds) };
  }
}
