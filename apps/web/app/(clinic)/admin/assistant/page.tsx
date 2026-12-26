import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { requireClinicMember, roleHome } from "@/lib/auth";
import type { assistantPage } from "@clinica/core/server/screens/admin";
import { load } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import AssistantSettings from "@/components/admin/staff-assistant/assistant-settings";

// Team assistant settings (#89) — clinic ADMIN only, like team & roles: no
// permission key opens it, so staff can't enable themselves or reroute alerts.
export default async function AssistantSettingsPage() {
  const ctx = await requireClinicMember();
  if (ctx.role !== Role.ADMIN) redirect(roleHome(ctx.role));

  const { view, hasOfficialNumber } = await load<typeof assistantPage>("team-assistant/settings");

  return (
    <div>
      <PageHeader
        title="مساعد الفريق"
        subtitle="إدارة العيادة بالمحادثة من واتساب، وتنبيهات الفريق على واتساب"
      />
      <AssistantSettings view={view} hasOfficialNumber={hasOfficialNumber} />
    </div>
  );
}
