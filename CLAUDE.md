# Clinica AI: project rules for Claude Code

## Layout (npm workspaces)

- `apps/web`: the Next.js app, the frontend only. It never reaches the database: import only types, and code without a database, from `packages/core` (`npm run lint` checks). `@/…` imports resolve here.
- `apps/api`: the NestJS API, the whole backend. It serves `/api/health`, `/api/me`, `/api/auth` (signing in), `/api/realtime` (the live inbox), `/api/agent` (the chat), `/api/inbox` (the team's conversations) and the WhatsApp webhooks, the areas listed in `docs/api.md`, and runs the background jobs.
  Its layout: `src/core/` is what every area builds on (database, http, queue, redis, realtime) and never imports from `src/modules/`; `src/modules/<area>/` holds one area's module, controllers and tests, and is listed in `src/modules/index.ts`. Services are in `packages/core`; `src/server/screens/` there gathers what each page shows.
- `packages/core`: services, AI agent and shared `lib`, imported as `@clinica/core/…`. Framework-free: no `next/*`, no React, no Nest. Use relative imports inside it, and `import "#server-only"` for modules that must not reach the browser.
- `packages/db`: Prisma schema and migrations.

Rules:

- An account belongs to **one clinic** (`User.clinicId`; null for platform admins). The same person at two clinics is two users. Look people up by email or phone only together with a clinic, and create logins only with `createAccount` (`packages/core/src/server/services/accounts.ts`). See `docs/auth.md`.
- The web proxy (`apps/web/proxy.ts`) only checks that a session cookie exists. Every page, server action and route handler must check access itself (`apps/web/lib/auth.ts`); a check in a layout does not protect its pages.
- Pages get their data with `load` from `apps/web/lib/api.ts`, one `GET` per page. What the caller may not see is left out by the API, not hidden by the page. Dates arrive as text: types in `apps/web/lib/api-types.ts`.
- Server actions are thin: they call the API with `api` from `apps/web/lib/api.ts` (ids in paths through `route`), then revalidate pages. Access checks, validation and database work belong in the API route and `packages/core`. How to add either: `docs/api.md`.
- Every API route needs an access decorator (`apps/api/src/modules/auth/access.decorators.ts`). A route without one is refused.
- Live updates: the visibility rule for each event is `realtimeEventFor` in `packages/core/src/server/services/realtime.ts`. In the browser use the hooks in `apps/web/hooks/use-realtime-messages.ts`, and pair them with `useRealtimeResync` to refetch after a gap.
- Files: `packages/core/src/lib/storage.ts` over any S3-compatible provider (`docs/storage.md`). Browsers upload with `uploadToTarget` (`apps/web/lib/upload.ts`); whoever records an upload checks it with `statPatientMedia` first.
- Background jobs: BullMQ on Redis, only in the API (`apps/api/src/modules/jobs/`, `docs/jobs.md`). Postgres records what is due and Redis only schedules it, so a job must be safe to run twice. The web app never uses Redis: it changes a row and a sweep picks it up. No secrets in job data.
- Run `npm test` after touching access rules, booking, jobs or the API (`npm run test:db:up` once first).

## Stack (verify in each workspace's package.json before assuming)

- Next.js 16 (App Router, `apps/web/app/`), React 19, TypeScript
- Tailwind CSS **3.4** (`apps/web/tailwind.config.ts`, tokens in `apps/web/app/globals.css`), not Tailwind v4
- shadcn/ui (`components.json`: style `new-york`, `cssVariables: true`, primitives in `@/components/ui`, icons from `lucide`)
- Motion: `framer-motion` and `gsap` are already installed. Don't add another animation library.
- Prisma migrations (`packages/db/prisma/schema.prisma`) on Supabase Postgres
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
- A theme is a set of **semantic CSS variables** using shadcn names: `--background`, `--foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--muted`, `--muted-foreground`, `--accent`, `--card`, `--card-foreground`, `--border`, `--ring`, `--radius`, plus font variables.
- Themes swap at runtime by changing the variables on the site's root wrapper. Components never change.
- Every palette must pass WCAG AA contrast (4.5:1 for body text).

### 3. Website section variants → `frontend-design`

Heroes, services, doctors, pricing/packages, offers, features, testimonials, branches/contact, CTAs, footers.

- Always use the `frontend-design` skill.
- **Never hardcode colors.** Bind every style to semantic tokens (`bg-background`, `text-foreground`, `bg-primary`, `border-border`, `rounded-[var(--radius)]`, …) so each variant works with every theme. No raw hex, and no `bg-white` or `text-gray-*`.
- Sections render the clinic's **dynamic data** (services, packages, offers, doctors, branches, contact info) from the database. Never use static copies of it. Every data-driven section must handle the empty case: hide the section, or show a fallback state in the editor.
- Animations must respect `prefers-reduced-motion`.
