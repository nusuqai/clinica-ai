import localFont from "next/font/local";

// Typefaces for the public clinic landing page only. They're loaded here, not
// in the root layout, so the dashboards keep the app fonts (Cairo + Tajawal
// 400/500). The `.landing-fonts` wrapper in globals.css repoints the app's
// font variables at these, so `font-heading` / `font-sans` inside the landing
// resolve to Readex Pro / Tajawal without touching any shared component.
//
// Self-hosted (./fonts, from Google Fonts) rather than next/font/google: the
// Google loader fetches at build time and broke Vercel builds when the
// response came back malformed ("Cannot read properties of null (reading '1')").

export const landingDisplay = localFont({
  src: [
    { path: "./fonts/ReadexPro-300.ttf", weight: "300", style: "normal" },
    { path: "./fonts/ReadexPro-400.ttf", weight: "400", style: "normal" },
    { path: "./fonts/ReadexPro-500.ttf", weight: "500", style: "normal" },
    { path: "./fonts/ReadexPro-600.ttf", weight: "600", style: "normal" },
    { path: "./fonts/ReadexPro-700.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-landing-display",
  display: "swap",
});

export const landingBody = localFont({
  src: [
    { path: "./fonts/Tajawal-400.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Tajawal-500.ttf", weight: "500", style: "normal" },
    { path: "./fonts/Tajawal-700.ttf", weight: "700", style: "normal" },
    { path: "./fonts/Tajawal-800.ttf", weight: "800", style: "normal" },
  ],
  variable: "--font-landing-body",
  display: "swap",
});
