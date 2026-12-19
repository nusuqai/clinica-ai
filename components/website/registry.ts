import type { ComponentCategory, SiteComponent } from "./define";
import { branchesFooter } from "./footers/branches";
import { invitationFooter } from "./footers/invitation";
import { mapFooter } from "./footers/map";
import { sitemapFooter } from "./footers/sitemap";
import { centeredHeader } from "./headers/centered";
import { directoryHeader } from "./headers/directory";
import { floatingHeader } from "./headers/floating";
import { infoBarHeader } from "./headers/info-bar";

/**
 * Every website component. Adding one here is all it takes to show it in the
 * catalogue with its config panel.
 */
export const SITE_COMPONENTS: SiteComponent[] = [
  infoBarHeader,
  floatingHeader,
  centeredHeader,
  directoryHeader,
  branchesFooter,
  sitemapFooter,
  invitationFooter,
  mapFooter,
];

export const CATEGORIES: { id: ComponentCategory; label: string }[] = [
  { id: "header", label: "الهيدر" },
  { id: "footer", label: "الفوتر" },
];

export const getSiteComponent = (id: string | null) => SITE_COMPONENTS.find((c) => c.id === id);
