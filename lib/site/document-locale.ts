import "server-only";
import { headers } from "next/headers";
import { getHostClinic } from "@/lib/auth";
import { PATH_HEADER, TENANT_HEADER } from "@/lib/clinic-url";
import { getHomeView, getPreviewByToken } from "@/server/services/site";
import type { Locale } from "./schema";

/**
 * The language of the page being rendered, for `<html lang dir>`. Everything
 * in the app is Arabic except a clinic website shown in English: its `/en`
 * address, `/` of a site whose main language is English, and their previews.
 * The site and preview lookups are the same cached ones the page itself makes.
 */
export async function documentLocale(): Promise<Locale> {
  const h = await headers();
  if (!h.get(TENANT_HEADER)) return "ar";
  const path = h.get(PATH_HEADER) ?? "";
  if (path === "/en") return "en";
  if (path === "/") {
    const clinic = await getHostClinic();
    const home = clinic ? await getHomeView(clinic.id) : null;
    return home?.view === "site" ? home.doc.locales.default : "ar";
  }
  const preview = /^\/site-preview\/([^/]+)(?:\/([a-z]{2}))?$/.exec(path);
  if (preview) {
    if (preview[2]) return preview[2] === "en" ? "en" : "ar";
    return (await getPreviewByToken(preview[1]))?.doc.locales.default ?? "ar";
  }
  return "ar";
}
