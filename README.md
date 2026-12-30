# Clinica AI

A clinic management platform built with Next.js, NestJS, Postgres and Prisma, with an
AI agent (LangChain/LangGraph) that handles WhatsApp-based patient interactions.

## Stack

- **Framework:** Next.js 16 (App Router) + React 19
- **Database:** Postgres (hosted on Supabase for now) via Prisma ORM
- **Accounts:** our own, one per clinic ([docs/auth.md](docs/auth.md))
- **Files:** any S3-compatible storage ([docs/storage.md](docs/storage.md))
- **AI Agent:** LangChain + LangGraph, traced with LangSmith
- **Messaging:** WhatsApp via Meta's Cloud API or Evolution API
- **Background jobs:** BullMQ on Redis ([docs/jobs.md](docs/jobs.md))
- **UI:** Tailwind CSS, Framer Motion, GSAP

## Project structure

```text
apps/web/         Next.js app
  app/(root)/       Landing page — the marketing site, or a clinic's public page (host-dependent)
  app/(auth)/       Login / register / verify / password flows, shared by every host
  app/(clinic)/     The clinic app: /admin, /doctor
  app/platform/     Platform-admin console (root domain only)
  server/actions/   Server actions
apps/api/         NestJS API (being introduced; will replace the server side of apps/web)
packages/core/    Code shared by both: services, AI agent, lib
packages/db/      Prisma schema and migrations
docker/           Evolution API, Redis, and the throwaway test database
docs/             Design and refactor documentation
```

## Multi-tenancy

Every clinic is served from its own subdomain of `NEXT_PUBLIC_ROOT_DOMAIN` —
`demo.clinica-ai.nusuqai.com` — and the root domain serves the marketing site
and the platform console. There is **one** set of routes: the Host decides which
clinic they belong to. The proxy (`apps/web/proxy.ts`) resolves the clinic from the subdomain and
stamps it on the request (`x-clinic-slug`); `apps/web/lib/auth.ts` reads it from there, so
no page, action or link ever carries a slug and every in-clinic link is plain and
root-relative (`/admin`, `/dashboard`). Nothing is rewritten or redirected
between hosts. Only cross-host links are absolute — build those with
`packages/core/src/lib/clinic-url.ts`.

In dev, browsers resolve `*.localhost` to 127.0.0.1 with no hosts-file entry, so
a clinic is reachable at `http://demo.localhost:3000` straight away.

## Getting started

1. Copy `.env.example` to `.env.local` (pointing at the local Postgres of `npm run db:up`),
   `.env.dev` (pointing at the dev-hosted Supabase project), and/or `.env.prod` (pointing
   at the production Supabase project), and fill in the values.

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the database, create its tables and generate the Prisma client
   ([more on migrations](packages/db/prisma/README.md)):

   ```bash
   npm run db:up
   npm run prisma:deploy
   npm run prisma:generate
   ```

4. Run the dev server:

   ```bash
   npm run dev          # against the local database
   npm run dev:dev      # against the dev-hosted Supabase project
   npm run dev:prod     # against the production Supabase project
   ```

## Scripts

No suffix runs against `.env.local` (local database), `:dev` against `.env.dev`
(dev-hosted Supabase project), `:prod` against `.env.prod` (production). `build`/`start`
are the exception — with no suffix they load no `.env` file at all, since Vercel injects
its own env vars for real deploys; use `build:local`/`start:local` etc. to test a
production build against a specific env locally.

| Script                                                | Description                                               |
| ----------------------------------------------------- | --------------------------------------------------------- |
| `dev` / `dev:dev` / `dev:prod`                        | Start the Next.js dev server (local / dev-hosted / prod)  |
| `build` / `build:local` / `build:dev` / `build:prod`  | Production build                                          |
| `start` / `start:local` / `start:dev` / `start:prod`  | Start the production server                               |
| `lint`                                                | Run ESLint                                                |
| `prisma:generate` / `:dev` / `:prod`                  | Generate the Prisma client                                |
| `prisma:migrate` / `:dev` / `:prod`                   | Create and apply a new migration                          |
| `prisma:push`                                         | Push schema changes without a migration (local only)      |
| `prisma:deploy` / `:dev` / `:prod`                    | Apply existing migrations (CI/production)                 |
| `accounts:report` / `:dev` / `:prod`                  | Who the accounts-per-clinic migration splits (reads only) |
| `prisma:studio` / `:dev` / `:prod`                    | Open Prisma Studio                                        |
| `supabase:start` / `supabase:stop` / `supabase:reset` | Manage the local Supabase stack                           |
| `tunnel`                                              | Expose localhost via ngrok (for WhatsApp webhook testing) |

## API and tests

```bash
npm run redis:up       # once: Redis for the background jobs, on port 6380
npm run storage:up     # once: file storage in place of S3, on port 9000 (docs/storage.md)
npm run api            # NestJS on http://localhost:4000 (API_PORT), against .env.local
npm run test:db:up     # once: throwaway Postgres and Redis, in memory
npm test               # tenant isolation, sign-in, permissions, booking, webhooks, jobs
```

Run `npm run api` alongside `npm run dev`: signing in (`/api/auth`), the live inbox
(`/api/realtime`), the chat (`/api/agent`) and the WhatsApp webhooks come from the API, and
Next forwards them there (`API_URL`). Without it nobody can sign in and no message is
answered.

`npm test` always uses the throwaway database and Redis, never the ones in your `.env` files.

## Deploying on Vercel

The app lives in `apps/web`, so the Vercel project's **Root Directory** must be `apps/web`,
with "Include files outside the root directory" on. Change it when this layout is deployed.

## Live updates

Triggers on `messages`, `escalations`, `staff_alerts`, `internal_notes` and `message_notes` send the
changed ids with Postgres `NOTIFY`. The API holds one connection that listens (`DIRECT_URL`, which must
not be a transaction pooler), loads each row, decides who may see it, and streams it over Server-Sent
Events. Nothing is replayed: after any gap the screens refetch.

To release it: run the migration, deploy the API, then deploy the web app built with `API_URL`.

## AI Agent

The agent lives in [packages/core/src/agent/](packages/core/src/agent/README.md) and runs in the API: the
website chat calls it directly (`apps/api/src/modules/ai-agent/`), and WhatsApp messages reach it
through the background jobs ([docs/jobs.md](docs/jobs.md)). It uses the same services in
`packages/core` as the rest of the app.
