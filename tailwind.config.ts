import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";
import typography from "@tailwindcss/typography";

const config: Config = {
  darkMode: ["class"],
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // ClinicaAI brand palette (preserved from the original Vite app)
        // Brand colours as "r g b" variables so a clinic's site can re-theme them
        // (defaults = the ClinicaAI navy #0B1F3A / cyan #00C2CB, in globals.css).
        primary: {
          DEFAULT: "rgb(var(--brand-primary) / <alpha-value>)",
          foreground: "hsl(var(--primary-foreground))",
        },
        accent: {
          DEFAULT: "rgb(var(--brand-accent) / <alpha-value>)",
          foreground: "hsl(var(--accent-foreground))",
        },
        // Page canvas / body text / card surface / heading ink, as "r g b"
        // variables so the clinic site can switch them for its dark mode
        // (light defaults = the original #F0F4F8 / #1C1C1E / white / brand navy).
        background: "rgb(var(--canvas) / <alpha-value>)",
        text: "rgb(var(--ink) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        heading: "rgb(var(--heading) / <alpha-value>)",
        // Clinic websites only (components/site): set by the site theme
        // (lib/site/theme.ts) and re-set inside each section band's tone.
        tint: "rgb(var(--site-tint) / <alpha-value>)",
        brand: "rgb(var(--site-brand) / <alpha-value>)",
        line: "rgb(var(--site-line) / <alpha-value>)",
        "muted-ink": "rgb(var(--site-muted-ink) / <alpha-value>)",
        "on-accent": "rgb(var(--site-on-accent) / <alpha-value>)",
        // shadcn/ui semantic tokens (driven by CSS variables in globals.css)
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        chart: {
          1: "hsl(var(--chart-1))",
          2: "hsl(var(--chart-2))",
          3: "hsl(var(--chart-3))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        foreground: "hsl(var(--foreground))",
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      fontFamily: {
        sans: ["var(--font-tajawal)", "sans-serif"],
        heading: ["var(--font-cairo)", "sans-serif"],
        serif: ["var(--font-amiri)", "serif"],
      },
      keyframes: {
        "caret-blink": {
          "0%,70%,100%": { opacity: "1" },
          "20%,50%": { opacity: "0" },
        },
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "caret-blink": "caret-blink 1.25s ease-out infinite",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [tailwindcssAnimate, typography],
};

export default config;
