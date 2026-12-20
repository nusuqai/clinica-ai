import { notFound } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loadContent } from "@/server/services/websiteContent";
import { loadSiteData } from "@/server/services/websiteData";
import { listMedia } from "@/server/services/websiteMedia";
import { ContentWorkspace } from "../../../_components/content-workspace";

/** The public records only the website needs: photos, reviews, cases, questions. */
export default async function ClinicContentPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePlatformAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const clinic = await prisma.clinic.findUnique({ where: { id }, select: { name: true } });
  if (!clinic) notFound();
  // First, because it gives new services and doctors their addresses.
  const data = await loadSiteData(id);
  const [content, media] = await Promise.all([loadContent(id), listMedia(id)]);
  return (
    <ContentWorkspace
      clinic={{ id, name: clinic.name }}
      content={content}
      data={data}
      media={media}
    />
  );
}
