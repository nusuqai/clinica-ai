import localFont from "next/font/local";
import type { FontPairKey } from "@/lib/site/font-pairs";

// Typefaces for clinic websites. Declared here (not in the root layout) so the
// dashboards keep the app fonts. Nothing is preloaded: a site uses one pair,
// and the browser fetches only the files of the families actually on the page.

// Markazi Text and Baloo Bhaijaan draw small for their size; `size-adjust`
// brings them level with the other faces, so every size in the site's type
// scale means the same thing whichever pair a theme uses.
const markazi = localFont({
  src: "./fonts/MarkaziText-var.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  declarations: [{ prop: "size-adjust", value: "124%" }],
});
const alexandria = localFont({
  src: "./fonts/Alexandria-var.woff2",
  weight: "100 900",
  display: "swap",
  preload: false,
});
const readex = localFont({
  src: "./fonts/ReadexPro-var.woff2",
  weight: "160 700",
  display: "swap",
  preload: false,
});
const baloo = localFont({
  src: "./fonts/BalooBhaijaan2-var.woff2",
  weight: "400 800",
  display: "swap",
  preload: false,
  declarations: [{ prop: "size-adjust", value: "106%" }],
});
const naskh = localFont({
  src: "./fonts/NotoNaskhArabic-var.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
});
const rubik = localFont({
  src: "./fonts/Rubik-var.woff2",
  weight: "300 900",
  display: "swap",
  preload: false,
});
const plex = localFont({
  src: [
    { path: "./fonts/IBMPlexSansArabic-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-Bold.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  preload: false,
});
const tajawal = localFont({
  src: [
    { path: "./fonts/Tajawal-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Tajawal-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Tajawal-Bold.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  preload: false,
});

const PAIRS: Record<FontPairKey, { display: string; body: string }> = {
  "markazi-plex": { display: markazi.style.fontFamily, body: plex.style.fontFamily },
  "alexandria-plex": { display: alexandria.style.fontFamily, body: plex.style.fontFamily },
  "readex-naskh": { display: readex.style.fontFamily, body: naskh.style.fontFamily },
  "baloo-rubik": { display: baloo.style.fontFamily, body: rubik.style.fontFamily },
  "readex-tajawal": { display: readex.style.fontFamily, body: tajawal.style.fontFamily },
};

/** CSS font-family values of a pair, for lib/site/theme.ts. */
export const fontFamilies = (pair: FontPairKey) => PAIRS[pair];
