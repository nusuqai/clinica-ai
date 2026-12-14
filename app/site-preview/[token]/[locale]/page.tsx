import { SitePreview, previewMetadata } from "@/components/site/site-preview";

export const metadata = previewMetadata;

export default async function SitePreviewLocalePage({
  params,
}: {
  params: Promise<{ token: string; locale: string }>;
}) {
  const { token, locale } = await params;
  return <SitePreview token={token} locale={locale} />;
}
