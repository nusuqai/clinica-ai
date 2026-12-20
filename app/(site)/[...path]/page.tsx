import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { LivePage } from "@/components/website/live-page";
import { findPage } from "@/server/services/liveSite";
import { pageMetadata } from "@/server/services/liveSiteSeo";

type Props = { params: Promise<{ path: string[] }> };

/** Arabic addresses arrive encoded. null = not a readable address. */
async function pathOf(params: Props["params"]): Promise<string | null> {
  try {
    return `/${(await params).path.map(decodeURIComponent).join("/")}`;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = await pathOf(params);
  const found = path && (await findPage(path));
  return found && "page" in found
    ? pageMetadata(found.page)
    : { title: "الصفحة غير موجودة", robots: { index: false } };
}

/**
 * Every page of a clinic's website except the home page. The app's own routes
 * come first; this one answers for the addresses that none of them has.
 */
export default async function ClinicSitePage({ params }: Props) {
  const path = await pathOf(params);
  const found = path && (await findPage(path));
  if (!found) notFound();
  if ("redirect" in found) permanentRedirect(encodeURI(found.redirect));
  return <LivePage live={found.page} />;
}
