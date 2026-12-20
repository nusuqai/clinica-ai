import { notFound, redirect } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/auth";
import { clinicUrl } from "@/lib/clinic-url";
import { getWebsite } from "@/server/services/website";
import { listMedia } from "@/server/services/websiteMedia";
import { loadSiteData } from "@/server/services/websiteData";
import { ClinicSiteWorkspace } from "../../_components/clinic-site-workspace";

export default async function ClinicSitePage({ params }: { params: Promise<{ id: string }> }) {
  await requirePlatformAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const website = await getWebsite(id);
  if (!website) redirect("/platform/website/clinics");
  const [data, media] = await Promise.all([loadSiteData(id), listMedia(id)]);
  return (
    <ClinicSiteWorkspace
      key={id}
      website={website}
      data={data}
      media={media}
      siteUrl={clinicUrl(website.clinic.slug)}
    />
  );
}
