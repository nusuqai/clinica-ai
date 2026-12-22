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
- **Lists are ordered by dragging.** Any list whose order matters uses `SortableList` / `SortableItem` / `DragHandle` from `app/platform/website/_components/sortable.tsx`, never up/down buttons.

### 2. Website themes & tokens → `ui-ux-pro-max`

Color palettes, typography scales, border radii, spacing density, and motion presets for clinic websites.

- Always use the `ui-ux-pro-max` skill (`--design-system`, `--domain color|typography`, and `--rtl` for Arabic).
- A theme is a set of **semantic CSS variables** using shadcn names: `--background`, `--foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--muted`, `--muted-foreground`, `--accent`, `--card`, `--card-foreground`, `--border`, `--ring`, `--radius`, plus font variables.
- Themes swap at runtime by changing the variables on the site's root wrapper. Components never change.
- Every palette must pass WCAG AA contrast (4.5:1 for body text).

### 3. Website section variants → `frontend-design`

Heroes, services, doctors, pricing/packages, offers, features, testimonials, branches/contact, CTAs, footers.

- Always use the `frontend-design` skill.
- **Never hardcode colors.** Bind every style to semantic tokens (`bg-background`, `text-foreground`, `bg-primary`, `border-border`, `rounded-[var(--radius)]`, …) so each variant works with every theme. No raw hex, and no `bg-white` or `text-gray-*`.
- Sections render the clinic's **dynamic data** (services, packages, offers, doctors, branches, contact info) from the database. Never use static copies of it. Every data-driven section must handle the empty case: hide the section, or show a fallback state in the editor.
- Animations must respect `prefers-reduced-motion`.
- **Every slider can be dragged.** Anything that moves between items (carousels, photo sliders, one-at-a-time reviews, the full-screen viewer) must move when dragged with the mouse or swiped with a finger, not only by its arrows or dots. Build on `Slider` or `Slides` (`components/website/carousel.tsx`) or `useSwipe` (`components/website/swipe.ts`). Never ship a slider that only moves by buttons.
- **Every image slot can be adjusted per screen size.** Wrap the box an image sits in with `Frame` (`components/website/frame.tsx`) and give the section an `imageView` option (`type: "imageView"`, defaulting to `{}`), so its frame shape or height, width, fit, focus point and zoom can be set for desktop, tablet and mobile. Use `sizing: false` for a full-section background. Tell `Frame` how it sits so a setting can never push it out: `fill` when it covers its box (`absolute inset-0`), `sizing={false}` when the design decides its size (a background, a mosaic tile), `floor={px}` when text lies on the photo.
- **A section can differ per screen size** (`hideOn`, `screens`; see `lib/website/screens.ts`). Draw sections only through `SiteSectionView` (editor) and `LiveSection` (live site), which draw one copy per look; never render `variantOf(section)` directly. Only the design may differ between sizes, never the content.
- **Dark mode comes from the palette.** A site in dark mode swaps the semantic tokens, so a section bound to them needs nothing more; anything hardcoded breaks in dark. A section's own dark backgrounds, colours and pictures (`section.dark`, `lib/website/dark.ts`) are drawn through `SiteSectionView` and `LiveSection` like screen sizes. A picture or logo that only suits one mode goes in that mode's option, not in CSS.
- **The clinic's identity belongs to its website.** Logo, dark logo, tab icon and link-preview picture are `theme.brand`; colours are the palette. The clinic itself has no logo or colours: anything outside the website (dashboard, lists, sign-in pages) uses the published ones (`websites.logoUrl`, `clinicThemeCss`).
- **The options panel hides options a variant does not use**, from `lib/website/inert.json`, which `npm run website:manifest` measures. Run it after changing a section. A component whose content waits for the visitor (a menu, a window, a finished flow) belongs in `INTERACTIVE` in `scripts/website-manifest.mjs`. An option that matters only while another is set a certain way gets a `when` rule (`withWhen` for a shared option); the manifest fails if a rule hides an option in use, and `npm run website:manifest -- --suggest` lists options that look as if they need one.
