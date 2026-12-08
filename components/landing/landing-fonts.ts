import { Readex_Pro, Tajawal } from "next/font/google";

// Typefaces for the public clinic landing page only. They're loaded here, not
// in the root layout, so the dashboards keep the app fonts (Cairo + Tajawal
// 400/500). The `.landing-fonts` wrapper in globals.css repoints the app's
// font variables at these, so `font-heading` / `font-sans` inside the landing
// resolve to Readex Pro / Tajawal without touching any shared component.

export const landingDisplay = Readex_Pro({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-landing-display",
  display: "swap",
});

export const landingBody = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700", "800"],
  variable: "--font-landing-body",
  display: "swap",
});
