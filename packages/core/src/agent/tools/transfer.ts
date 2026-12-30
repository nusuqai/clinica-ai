import "#server-only";
import { z } from "zod";
import type { DynamicStructuredTool } from "@langchain/core/tools";
import type { AgentContext } from "../types";
import { routeConversation, routableBranches } from "../../server/services/agentRouting";
import { jsonTool } from "./shared";

export const TRANSFER_TOOL = "transfer_to_branch";

/**
 * Branch routing (Clinic.branchRouting): hands the chat to another branch's AI
 * agent, or back to reception. The runner then has the new agent answer the
 * same message at once (generateAgentReply), so this agent never writes the
 * hand-over reply itself. Only built when ctx.seat.routing is on.
 */
export function transferTool(ctx: AgentContext): DynamicStructuredTool {
  const fromBranchId = ctx.seat?.homeBranch?.id ?? null;
  const atReception = ctx.seat?.kind === "reception";
  return jsonTool(
    {
      name: TRANSFER_TOOL,
      description: atReception
        ? "حوّل المريض إلى موظف الفرع الذي اختاره ليكمل معه (الحجز والأسعار والخدمات). استدعها فور أن يحدد المريض الفرع. branchId من قائمة الفروع المتاحة للتحويل في التعليمات. note: ملخص قصير لما يريده المريض حتى لا يكرره."
        : "حوّل المريض إلى فرع آخر (branchId) أو إلى الاستقبال (branchId=null) — فقط بعد أن يوافق المريض صراحةً على التحويل. note: ملخص قصير لما يريده المريض حتى لا يكرره.",
      schema: z.object({
        branchId: atReception
          ? z.string().describe("الفرع المختار")
          : z.string().nullable().describe("الفرع الجديد، أو null للاستقبال"),
        note: z.string().nullable().describe("ما يريده المريض، باختصار"),
      }),
    },
    async ({ branchId }) => {
      const target = branchId ?? null;
      if (target !== null && target === fromBranchId) {
        return { error: "المريض بالفعل مع هذا الفرع — أكمل معه بنفسك" };
      }
      const res = await routeConversation(ctx.clinicId, ctx.conversationId, target);
      if (!res.ok) {
        const branches = await routableBranches(ctx.clinicId);
        return {
          error: res.error,
          availableBranches: branches.map((b) => ({ branchId: b.id, name: b.name })),
        };
      }
      return {
        transferred: true,
        to: res.data.branch?.name ?? "الاستقبال",
        // Usually the runner hands the turn to the new agent and this reply is
        // dropped; it is sent only when nobody there is on shift right now.
        instruction:
          "تم التحويل. اكتب للمريض جملة واحدة قصيرة أنك حوّلته وأن الفريق هناك سيكمل معه.",
      };
    }
  );
}
