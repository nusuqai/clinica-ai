"use server";

import { revalidatePath } from "next/cache";
import { api, route, type ApiResult } from "@/lib/api";

// The clinic's team and its roles: apps/api/src/modules/team. Clinic admins only.

type ActionResult = { ok: true; notice?: string } | { ok: false; error: string };

export interface BranchSelectionInput {
  allBranches: boolean;
  branchIds: string[];
}

export interface RoleFormInput {
  name: string;
  description: string;
  permissions: string[];
}

function teamResult(res: ApiResult): ActionResult {
  if (!res.ok) return { ok: false, error: res.error };
  revalidatePath("/admin/team", "page");
  return { ok: true };
}

/** For changes to what a member may open: that shapes every page of the dashboard. */
function accessResult(res: ApiResult): ActionResult {
  if (!res.ok) return { ok: false, error: res.error };
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function createRoleAction(input: RoleFormInput): Promise<ActionResult> {
  const res = await api.post<{ id: string }>("team/roles", input);
  return teamResult(res.ok ? { ok: true, data: undefined } : res);
}

export async function updateRoleAction(
  roleId: string,
  input: RoleFormInput
): Promise<ActionResult> {
  return accessResult(await api.put(route`team/roles/${roleId}`, input));
}

export async function deleteRoleAction(roleId: string): Promise<ActionResult> {
  return teamResult(await api.delete(route`team/roles/${roleId}`));
}

export async function inviteTeamMemberAction(input: {
  email: string;
  fullName: string;
  /** "admin", or a role's id. */
  assignment: string;
  branches?: BranchSelectionInput;
}): Promise<ActionResult> {
  const res = await api.post<{ emailSent: boolean }>("team/members", input);
  if (!res.ok) return { ok: false, error: res.error };
  revalidatePath("/admin/team", "page");
  return {
    ok: true,
    notice: res.data.emailSent
      ? "تمت إضافة العضو وأُرسلت له دعوة على بريده الإلكتروني"
      : "تمت إضافة العضو، لكن تعذّر إرسال بريد الدعوة — يمكنه استخدام «نسيت كلمة المرور» من صفحة الدخول",
  };
}

export async function changeTeamMemberRoleAction(
  userId: string,
  assignment: string
): Promise<ActionResult> {
  return teamResult(await api.put(route`team/members/${userId}/role`, { assignment }));
}

/** Re-sends the invite email to a member who hasn't signed in yet. */
export async function resendTeamInviteAction(userId: string): Promise<ActionResult> {
  const res = await api.post(route`team/members/${userId}/invite`);
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, notice: "أُعيد إرسال الدعوة إلى بريده الإلكتروني" };
}

/** Sets which branches a staff member works in (or all of them). */
export async function setTeamMemberBranchesAction(
  userId: string,
  branches: BranchSelectionInput
): Promise<ActionResult> {
  return accessResult(await api.put(route`team/members/${userId}/branches`, branches));
}

export async function removeTeamMemberAction(userId: string): Promise<ActionResult> {
  const result = teamResult(await api.delete(route`team/members/${userId}`));
  if (result.ok) revalidatePath("/admin/patients", "page");
  return result;
}
