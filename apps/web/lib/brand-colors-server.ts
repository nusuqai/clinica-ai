import { unstable_cache } from "next/cache";
import sharp from "sharp";
import {
  brandColorsFromPixels,
  brandCssVars,
  type BrandColors,
} from "@clinica/core/lib/brand-colors";

// Server-side fallback for the clinic site's theme: when a clinic has a logo
// but no saved colours (e.g. the logo was set before colour extraction existed,
// or the admin never saved the picked colours), take them from the logo here.
// Saved colours always win — this only fills the gap.

const MAX_BYTES = 2 * 1024 * 1024;

async function extract(logoUrl: string): Promise<BrandColors | null> {
  try {
    const res = await fetch(logoUrl, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength === 0 || buf.byteLength > MAX_BYTES) return null;
    const { data } = await sharp(buf)
      .resize(96, 96, { fit: "inside" })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    return brandColorsFromPixels(data);
  } catch {
    // Unreadable or unsupported image (e.g. .ico): keep the default theme.
    return null;
  }
}

/**
 * Theme colours picked from a logo URL, cached per URL — a new logo is a new
 * URL (uploads get a fresh file name), so the cache never goes stale.
 */
export function logoBrandColors(logoUrl: string): Promise<BrandColors | null> {
  return unstable_cache(() => extract(logoUrl), ["logo-brand-colors", logoUrl], {
    revalidate: false,
  })();
}

/**
 * The `<style>` text that re-themes a clinic's public pages (landing, sign-in,
 * patient pages): its saved colours, else colours from its logo, else null
 * (platform defaults). Values are "r g b" numbers built from parsed hex —
 * never raw admin input. Set on <html> while such a page is shown (any page
 * with the `.landing-fonts` wrapper), so portaled dialogs follow too.
 */
export async function clinicThemeCss(clinic: {
  primaryColor: string | null;
  accentColor: string | null;
  logoUrl: string | null;
}): Promise<string | null> {
  const fromLogo =
    !clinic.primaryColor && !clinic.accentColor && clinic.logoUrl
      ? await logoBrandColors(clinic.logoUrl)
      : null;
  const vars = fromLogo
    ? brandCssVars(fromLogo.primary, fromLogo.accent)
    : brandCssVars(clinic.primaryColor, clinic.accentColor);
  return vars
    ? `html:has(.landing-fonts){--brand-primary:${vars.primary};--brand-accent:${vars.accent};}`
    : null;
}
