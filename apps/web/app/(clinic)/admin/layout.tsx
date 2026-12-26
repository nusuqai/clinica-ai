import { redirect } from "next/navigation";
import { ClinicKind, Role } from "@prisma/client";
import { requireClinicMember, roleHome } from "@/lib/auth";
import type { adminShell } from "@clinica/core/server/screens/admin";
import { load } from "@/lib/api";
import { isDashboardRole } from "@clinica/core/lib/permissions";
import DashboardShell from "@/components/general/dashboard-shell";
import ChatBubble from "@/components/chat/chat-bubble";

// The admin dashboard is shared by the clinic ADMIN and its STAFF. The layout
// only lets them in and trims the shell; each page guards its own permission
// (requirePermission), and team management is ADMIN-only.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireClinicMember();
  if (!isDashboardRole(ctx.role)) redirect(roleHome(ctx.role));

  const isClinicAdmin = ctx.role === Role.ADMIN;
  // Only what this member may see comes back.
  const { assistantOpen, escalated, needsMe, units } =
    await load<typeof adminShell>("dashboard/shell");

  return (
    <DashboardShell
      role="admin"
      userFullName={ctx.user.profile.fullName || ctx.user.email || "مسؤول"}
      userEmail={ctx.user.email}
      initialUnresolvedEscalationConversationIds={escalated}
      clinicId={ctx.clinic.id}
      userId={ctx.user.id}
      initialNeedsMeCount={needsMe}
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
      {assistantOpen && <ChatBubble variant="staff" />}
    </DashboardShell>
  );
}
