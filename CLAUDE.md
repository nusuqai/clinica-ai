# Clinica AI: project rules for Claude Code

## Stack (verify in package.json before assuming)

- Next.js 15 (App Router, `app/`), React 19, TypeScript
- Tailwind CSS **3.4** (`tailwind.config.ts`, tokens in `app/globals.css`), not Tailwind v4
- shadcn/ui (`components.json`: style `new-york`, `cssVariables: true`, primitives in `@/components/ui`, icons from `lucide`)
- Motion: `framer-motion` and `gsap` are already installed. Don't add another animation library.
- Prisma migrations (`prisma/schema.prisma`) on Supabase Postgres
- UI is **Arabic-first and RTL**. Every component must work in `dir="rtl"`: use logical utilities (`ms-*`/`me-*`/`ps-*`/`pe-*`/`start-*`/`end-*`), mirror directional icons, and check carousels and motion paths.

## Project skills (`.claude/skills/`)

Skills are tracked in git so every developer gets them. Add new ones under `.claude/skills/<name>/`, not `~/.claude/`.

## Website builder: skill routing

The website builder has three layers. Each one uses a specific skill:

### 1. Builder editor UI → `interface-design`

Sidebars, toolbars, canvas controls, section list and reordering, property inspectors, theme pickers, and publish/preview chrome.

- Always use the `interface-design` skill.
- Build from shadcn/ui primitives in `@/components/ui`. Don't hand-roll dropdowns, dialogs, popovers or tabs.
- Aim for a clean SaaS workspace hierarchy: one focal point (the canvas), quiet chrome, and one depth strategy.

### 2. Website themes & tokens → `ui-ux-pro-max`

Color palettes, typography scales, border radii, spacing density, and motion presets for clinic websites.

- Always use the `ui-ux-pro-max` skill (`--design-system`, `--domain color|typography`, and `--rtl` for Arabic).
- A theme is a set of **semantic CSS variables**, written by `lib/site/theme.ts` from the site's design system (6 colors, font pair, radius, density, button shape, light/dark). It sets this app's own tokens as `r g b` (`--canvas`, `--ink`, `--surface`, `--heading`, `--brand-primary`, `--brand-accent`, and the site-only `--site-tint`, `--site-brand`, `--site-line`, `--site-muted-ink`, `--site-on-accent`), the shadcn ones as `h s% l%` (`--background`, `--foreground`, `--primary`, `--card`, `--muted`, `--border`, `--ring`, …), plus `--radius` and the font variables.
- Themes swap at runtime by changing the variables on the site's root wrapper. Components never change.
- Every palette must pass WCAG AA contrast (4.5:1 for body text).

### 3. Website section variants → `frontend-design`

Heroes, services, doctors, pricing/packages, offers, features, testimonials, branches/contact, CTAs, footers.

- Always use the `frontend-design` skill.
- **Never hardcode colors.** Bind every style to semantic tokens (`bg-background`, `text-text`, `text-heading`, `bg-surface`, `bg-tint`, `bg-primary`, `bg-accent`, `text-brand`, `border-line`, `text-muted-ink`, `text-on-accent`, `rounded-[var(--radius)]`, …) so each variant works with every theme. No raw hex, and no `bg-white` or `text-gray-*`.
- Sections render the clinic's **dynamic data** (services, packages, offers, doctors, branches, contact info) from the database. Never use static copies of it. Every data-driven section must handle the empty case: hide the section, or show a fallback state in the editor.
- Animations must respect `prefers-reduced-motion`.

### Where it lives, and two rules that are easy to break

Design, data model and status: `docs/website-builder.md`. Document schema, section catalog, themes and templates: `lib/site/`. Rendering: `components/site/`. Editor: `app/platform/clinics/[id]/_components/site/`.

- **Clinic sites are sent whole.** Don't add a `loading.tsx` under `app/(root)`: it would stream every clinic site in behind a skeleton and hide its content from crawlers until scripts run.
- **Keep clinic sites light.** The old landing page and the platform landing share the `/` route with clinic sites, so their client components are imported through `components/landing/lazy.tsx` and `components/marketing/lazy.tsx`. In `components/site`, heavy interactive code (booking flow, dialogs, chat) is loaded on demand.
