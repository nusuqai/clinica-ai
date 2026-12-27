import "server-only";
import { tool, type DynamicStructuredTool } from "@langchain/core/tools";
import type { AgentContext } from "@/agent/types";

/**
 * An agent tied to one branch in "this branch only" mode (AiAgent.branchAccess
 * = OWN_BRANCH, see AgentSeat.ownBranchOnly) works for that branch alone: the
 * catalog and schedule tools default to it, and refuse another branch. General
 * clinic info (get_clinic_info, list_branches, get_branch_info) stays open, so
 * the agent can still give the patient another branch's address and phones.
 *
 * Tools that act on a record (book, cancel, reschedule, packages, operations)
 * check the record's branch themselves — see agent/tools/patient.ts.
 */

/** Tools whose `branchId` argument is defaulted to, and limited to, the branch. */
const BRANCH_ARG_TOOLS = new Set([
  "list_doctors",
  "get_doctor_working_hours",
  "get_doctor_availability",
  "search_services",
  "get_service",
  "list_service_providers",
  "get_service_savings",
  "list_packages",
  "request_package",
  "list_my_appointments",
]);

/** The branch a "this branch only" agent is limited to, else null. */
export function ownBranchOf(ctx: AgentContext): { id: string; name: string } | null {
  return ctx.seat?.ownBranchOnly ? ctx.seat.homeBranch : null;
}

/** The refusal a "this branch only" agent gets for another branch. */
export function outsideBranchError(ctx: AgentContext): { error: string; outsideBranch: true } {
  const own = ownBranchOf(ctx);
  const transfer = ctx.seat?.routing
    ? " أو اعرض عليه التحويل لذلك الفرع (transfer_to_branch) بعد موافقته"
    : "";
  return {
    outsideBranch: true,
    error: `أنت تعمل لفرع «${own?.name ?? ""}» فقط: لا يمكنك عرض خدمات أو أسعار أو مواعيد أو سجلات فرع آخر ولا الحجز فيه. أعطِ المريض بيانات التواصل مع ذلك الفرع (get_branch_info)${transfer}.`,
  };
}

export function applyBranchGuard(
  tools: DynamicStructuredTool[],
  ctx: AgentContext
): DynamicStructuredTool[] {
  const own = ownBranchOf(ctx);
  if (!own) return tools;
  return tools.map((t) => {
    if (!BRANCH_ARG_TOOLS.has(t.name)) return t;
    return tool(
      async (input: Record<string, unknown>) => {
        const branchId = input.branchId;
        if (typeof branchId === "string" && branchId && branchId !== own.id) {
          return JSON.stringify(outsideBranchError(ctx));
        }
        return t.invoke({ ...input, branchId: own.id });
      },
      { name: t.name, description: t.description, schema: t.schema }
    ) as DynamicStructuredTool;
  });
}
