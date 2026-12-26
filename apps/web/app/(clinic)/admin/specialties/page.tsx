import { requirePermission } from "@/lib/auth";
import type { specialtiesPage } from "@clinica/core/server/screens/admin";
import { load } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import SpecialtiesManager from "./_components/specialties-manager";

export default async function AdminSpecialtiesPage() {
  await requirePermission("clinic");
  const specialties = await load<typeof specialtiesPage>("specialties");

  return (
    <div>
      <PageHeader title="التخصصات" subtitle={`${specialties.length} تخصص`} />
      <SpecialtiesManager specialties={specialties} />
    </div>
  );
}
