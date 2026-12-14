import { SitePreview, previewMetadata } from "@/components/site/site-preview";

export const metadata = previewMetadata;

export default async function SitePreviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <SitePreview token={token} />;
}
