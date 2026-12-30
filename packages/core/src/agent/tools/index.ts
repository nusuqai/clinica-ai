import "#server-only";
import { Channel } from "@prisma/client";
import type { DynamicStructuredTool } from "@langchain/core/tools";
import type { AgentContext } from "../types";
import { commonTools } from "./common";
import { knowledgeTools } from "./knowledge";
import { serviceTools } from "./services";
import { patientTools } from "./patient";
import { patientOperationTools } from "./operations";
import { escalationTool } from "./escalation";
import { optOutMarketingTool } from "./optOut";
import { registerInClinicTool } from "./registration";
import { claimWebLoginTool } from "./claim";
import { isSoloClinic } from "../../server/services/clinic-kind";
import { getStaffTools } from "./staff";
import { transferTool } from "./transfer";
import { applyBranchGuard } from "./branchGuard";

// A solo-doctor clinic has one doctor, so there is nothing to list or search
// by specialty — withheld so the model never starts a "which doctor / which
// specialty?" flow (list_doctors offers specialties as filter choices). The
// doctor's id and profile are in the system prompt instead (agent/prompts.ts).
const SOLO_HIDDEN_TOOLS = new Set([
  "list_doctors",
  "list_specialties",
]);

// Branch routing's reception agent answers and routes, but never books or
// changes anything: booking is the branch agent's job (it knows the branch's
// doctors, slots and prices). Reading records and replying to a reminder stay.
const RECEPTION_HIDDEN_TOOLS = new Set([
  "book_appointment",
  "book_order_appointment",
  "cancel_appointment",
  "reschedule_appointment",
  "request_package",
  "request_operation",
]);

/**
 * Returns EXACTLY the tools the actor's role may use. Out-of-role tools are
 * never constructed, so the model cannot see or call them. Then the agent's
 * seat (agentRouting) narrows them: reception can't book, a "this branch only"
 * agent is held to its branch, and with branch routing on the agent can hand
 * the patient over (transfer_to_branch).
 */
export async function getToolsForRole(ctx: AgentContext): Promise<DynamicStructuredTool[]> {
  // A clinic member talking to the team assistant (#89): their own tool set.
  if (ctx.staff) return getStaffTools(ctx);
  const tools = await roleTools(ctx);
  const seat = ctx.seat;
  const seated = seat?.kind === "reception"
    ? tools.filter((t) => !RECEPTION_HIDDEN_TOOLS.has(t.name))
    : tools;
  return [
    ...applyBranchGuard(seated, ctx),
    ...(seat?.routing ? [transferTool(ctx)] : []),
  ];
}

async function roleTools(ctx: AgentContext): Promise<DynamicStructuredTool[]> {
  const solo = await isSoloClinic(ctx.clinicId).catch(() => false);
  const common = commonTools(ctx.clinicId).filter((t) => !solo || !SOLO_HIDDEN_TOOLS.has(t.name));
  const base = [
    ...common,
    ...serviceTools(ctx.clinicId),
    ...knowledgeTools(ctx.clinicId),
    escalationTool(ctx),
    // Campaigns only reach WhatsApp contacts.
    ...(ctx.channel === Channel.WHATSAPP ? [optOutMarketingTool(ctx)] : []),
  ];

  // Claiming website access (attach email + set-password link) only makes sense
  // on WhatsApp — a web user is already logged in.
  const claim = ctx.channel === Channel.WHATSAPP ? [claimWebLoginTool(ctx)] : [];

  // Unknown WhatsApp contact / anonymous web guest → info + human handoff.
  //
  // `register_in_clinic` provisions an account from the contact's phone, so it
  // only works on WhatsApp (where the phone is known). A web guest has no phone
  // and is instead told — by GUEST_WEB_GUIDE — to create an account / sign in
  // from the website, so the tool is withheld there to keep the model from
  // attempting a registration it cannot complete.
  if (ctx.role === null) {
    const register = ctx.channel === Channel.WHATSAPP ? [registerInClinicTool(ctx)] : [];
    return [...base, ...register, ...claim];
  }

  // Only patients act through the agent. Clinic team members (ADMIN / STAFF)
  // and doctors work from their dashboards and have no assistant of their own —
  // if one of them writes in (e.g. from their own phone on WhatsApp) they get
  // the same info-only tools as an unknown contact, and nothing that acts.
  if (ctx.role === "PATIENT")
    return [...base, ...patientTools(ctx), ...patientOperationTools(ctx), ...claim];
  return base;
}
