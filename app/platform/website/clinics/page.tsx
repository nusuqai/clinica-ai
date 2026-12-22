import { requirePlatformAdmin } from "@/lib/auth";
import { clinicUrl } from "@/lib/clinic-url";
import { prisma } from "@/lib/prisma";
import { ClinicSitesList } from "../_components/clinic-sites-list";

export default async function ClinicSitesPage() {
  await requirePlatformAdmin();
  const clinics = await prisma.clinic.findMany({
    orderBy: [{ website: { createdAt: "desc" } }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      isActive: true,
      website: {
        select: {
          logoUrl: true,
          draftUpdatedAt: true,
          published: { select: { number: true, publishedAt: true } },
        },
      },
    },
  });
  return (
    <ClinicSitesList
      clinics={clinics.map(({ website, ...clinic }) => ({
        ...clinic,
        logoUrl: website?.logoUrl ?? null,
        url: clinicUrl(clinic.slug),
        site: website && {
          version: website.published?.number ?? null,
          changed: !!website.published && website.draftUpdatedAt > website.published.publishedAt,
        },
      }))}
    />
  );
}
