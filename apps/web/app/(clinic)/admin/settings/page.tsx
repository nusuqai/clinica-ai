import { requirePermission } from "@/lib/auth";
import type { clinicInfoPage } from "@clinica/core/server/screens/admin";
import { load } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import ClinicInfoForm from "./_components/clinic-info-form";

export default async function AdminSettingsPage() {
  await requirePermission("clinic");
  const info = await load<typeof clinicInfoPage>("clinic");

  return (
    <div>
      <PageHeader title="معلومات العيادة" subtitle="النبذة، الأرقام العامة، وحسابات التواصل" />
      <ClinicInfoForm info={info} />
    </div>
  );
}
