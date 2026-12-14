import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getHostClinic } from "@/lib/auth";
import { clinicOrigin } from "@/lib/clinic-url";
import { LOCALES, type Locale } from "@/lib/site/schema";
import { getPreviewByToken } from "@/server/services/site";
import { SiteRenderer } from "./site-renderer";

// The private preview of a site's draft: /site-preview/<token>[/<language>] on
// the clinic's own address. Anyone with the link can see it; nothing here is
// indexed, and the link's secret can be replaced from the editor.

export const previewMetadata: Metadata = {
  title: "معاينة الموقع",
  robots: { index: false, follow: false, nocache: true },
  // Keeps the secret in the address out of the Referer of outgoing links.
  referrer: "no-referrer",
};

export async function SitePreview({ token, locale }: { token: string; locale?: string }) {
  const [preview, host] = await Promise.all([getPreviewByToken(token), getHostClinic()]);
  // The draft is shown only on its own clinic's address.
  if (!preview || !host || host.id !== preview.clinic.id) notFound();
  const { doc, clinic } = preview;
  const requested = (LOCALES as readonly string[]).includes(locale ?? "")
    ? (locale as Locale)
    : null;
  if (locale && (!requested || !doc.locales.enabled.includes(requested))) notFound();
  return (
    <SiteRenderer
      clinic={clinic}
      doc={doc}
      locale={requested ?? doc.locales.default}
      origin={clinicOrigin(clinic.slug)}
      basePath={`/site-preview/${token}`}
      preview
    />
  );
}
