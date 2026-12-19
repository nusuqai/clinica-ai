import { notFound } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/auth";
import { getTenantSlug } from "@/lib/tenant";
import { PreviewStage } from "./preview-stage";

/**
 * The page inside the catalogue's preview frame. It sits in its own route group
 * so it gets no dashboard shell, and repeats the platform layout's checks.
 */
export default async function WebsitePreviewPage() {
  if (await getTenantSlug()) notFound();
  await requirePlatformAdmin();
  return <PreviewStage />;
}
