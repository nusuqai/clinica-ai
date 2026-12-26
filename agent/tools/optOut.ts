import "server-only";
import { z } from "zod";
import type { DynamicStructuredTool } from "@langchain/core/tools";
import type { AgentContext } from "@/agent/types";
import { jsonTool } from "./shared";
import { optOutByAi } from "@/server/services/campaigns/optOut";

/**
 * WhatsApp contacts only (hidden numbers included). Adds the number to the clinic's
 * opted-out list so no campaign messages it again. The exact stop keywords are
 * caught before the AI runs (whatsappIngest → detectOptOutReply); this covers
 * any other wording. Normal conversation is unaffected.
 */
export function optOutMarketingTool(ctx: AgentContext): DynamicStructuredTool {
  return jsonTool(
    {
      name: "opt_out_marketing",
      description:
        "استخدمه فقط عندما يطلب المستخدم بوضوح إيقاف الرسائل الترويجية أو العروض أو الحملات من العيادة بأي صيغة. يضيف رقمه إلى قائمة الإيقاف فلا تصله رسائل الحملات بعد ذلك، ويبقى بإمكانه مراسلة العيادة والرد عليه كالمعتاد.",
      schema: z.object({}),
    },
    async () => {
      const r = await optOutByAi({ clinicId: ctx.clinicId, conversationId: ctx.conversationId });
      return { optedOut: r.recorded, alreadyOptedOut: r.alreadyOptedOut };
    },
  );
}
