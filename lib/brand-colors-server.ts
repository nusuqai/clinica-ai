import "server-only";
import { getLiveWebsite } from "@/server/services/website";
import { brandCssVars } from "./brand-colors";

/**
 * The `<style>` text that re-themes a clinic's own pages (sign-in, patient
 * pages, the standard landing page) in its published website's colours, or
 * null (platform defaults) while it has none. Values are "r g b" numbers built
 * from parsed hex. Set on <html> while such a page is shown (any page with the
 * `.landing-fonts` wrapper), so portaled dialogs follow too.
 */
export async function clinicThemeCss(clinicId: string): Promise<string | null> {
  const live = await getLiveWebsite(clinicId);
  if (!live) return null;
  const { primary, accent } = live.design.theme.palette;
  const vars = brandCssVars(primary, accent);
  return vars
    ? `html:has(.landing-fonts){--brand-primary:${vars.primary};--brand-accent:${vars.accent};}`
    : null;
}
