import { requireClinicMember } from "@/lib/auth";
import type { doctorShell } from "@clinica/core/server/screens/doctor";
import { load } from "@/lib/api";
import DashboardShell from "@/components/general/dashboard-shell";
import ChatBubble from "@/components/chat/chat-bubble";

export default async function DoctorLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireClinicMember(["DOCTOR"]);
  const { assistantOpen } = await load<typeof doctorShell>("doctor/shell");

  return (
    <DashboardShell
      role="doctor"
      userFullName={ctx.user.profile.fullName || ctx.user.email || "طبيب"}
      userEmail={ctx.user.email}
      clinicId={ctx.clinic.id}
      clinicName={ctx.clinic.name}
      clinicLogoUrl={ctx.clinic.logoUrl}
      viaPlatformAdmin={ctx.viaPlatformAdmin}
    >
      {children}
      {/* Team assistant (#89) — only when it's open to this member. */}
      {assistantOpen && <ChatBubble variant="staff" />}
    </DashboardShell>
  );
}
