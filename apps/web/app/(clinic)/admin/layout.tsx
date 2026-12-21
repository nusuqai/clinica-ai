import { redirect } from "next/navigation";
import { ClinicKind, Role } from "@prisma/client";
import { can, requireClinicMember, roleHome } from "@/lib/auth";
import { isDashboardRole } from "@clinica/core/lib/permissions";
import DashboardShell from "@/components/general/dashboard-shell";
import ChatBubble from "@/components/chat/chat-bubble";
import { assistantOpenFor } from "@clinica/core/server/services/staff/access";
import {
  countNeedsMe,
  getUnresolvedEscalationConversationIds,
} from "@clinica/core/server/services/messages";
import { inboxNumberScope } from "@clinica/core/lib/inbox-scope";
import { getClinicUnitSummary } from "@clinica/core/server/services/aiCredit";

// The admin dashboard is shared by the clinic ADMIN and its STAFF. The layout
// only lets them in and trims the shell; each page guards its own permission
// (requirePermission), and team management is ADMIN-only.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireClinicMember();
  if (!isDashboardRole(ctx.role)) redirect(roleHome(ctx.role));

  const isClinicAdmin = ctx.role === Role.ADMIN;
  const showAssistant =
    !ctx.viaPlatformAdmin && (await assistantOpenFor(ctx.clinic.id, ctx.user.id));
  // Only fetch what this member is allowed to see in the shell.
  const [initialUnresolvedEscalationConversationIds, units, initialNeedsMeCount] =
    await Promise.all([
      can(ctx, "messages")
        ? inboxNumberScope(ctx).then((scope) =>
            getUnresolvedEscalationConversationIds(ctx.clinic.id, scope)
          )
        : [],
      can(ctx, "agent") ? getClinicUnitSummary(ctx.clinic.id) : null,
      can(ctx, "messages")
        ? inboxNumberScope(ctx).then((scope) => countNeedsMe(ctx.clinic.id, ctx.user.id, scope))
        : 0,
    ]);

  return (
    <DashboardShell
      role="admin"
      userFullName={ctx.user.profile.fullName || ctx.user.email || "مسؤول"}
      userEmail={ctx.user.email}
      initialUnresolvedEscalationConversationIds={initialUnresolvedEscalationConversationIds}
      clinicId={ctx.clinic.id}
      userId={ctx.user.id}
      initialNeedsMeCount={initialNeedsMeCount}
      clinicName={ctx.clinic.name}
      clinicLogoUrl={ctx.clinic.logoUrl}
      aiUnits={
        units
          ? {
              balance: units.unitBalance,
              low: units.lowUnits,
              sufficient: units.unitsSufficient,
            }
          : null
      }
      viaPlatformAdmin={ctx.viaPlatformAdmin}
      isClinicAdmin={isClinicAdmin}
      permissions={ctx.permissions}
      roleLabel={isClinicAdmin ? null : (ctx.roleName ?? "موظف")}
      soloDoctor={ctx.clinic.kind === ClinicKind.SOLO_DOCTOR}
    >
      {children}
      {/* Team assistant (#89) — only when it's open to this member. */}
      {showAssistant && <ChatBubble variant="staff" />}
    </DashboardShell>
  );
}
