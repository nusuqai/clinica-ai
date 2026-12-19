import type { ConfigValues } from "./fields";
import type { Locale, SiteTheme } from "./types";

/**
 * The catalogue draws components inside an iframe, so phone and tablet sizes
 * use the real breakpoints and fixed elements stay inside the frame. These are
 * the messages between the two.
 */
export const PREVIEW_PATH = "/platform/website-preview";

export interface PreviewState {
  componentId: string;
  config: ConfigValues;
  theme: SiteTheme;
  locale: Locale;
}

export type PreviewMessage =
  { type: "site-preview:ready" } | { type: "site-preview:render"; state: PreviewState };
