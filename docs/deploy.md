# Deployment options

How Clinica AI is deployed today, and the options for moving it (fully or partly)
to AWS. It lists what each option requires, what code has to change, and a rough
monthly cost.

> **Prices** are approximate on-demand list prices (us-east-1, late 2026). Middle
> East regions (Bahrain `me-south-1`, UAE `me-central-1`) are ~10–20% higher, and a
> 1-year Savings Plan / Reserved Instance cuts EC2/RDS by ~30–40%. Check the
> [AWS Pricing Calculator](https://calculator.aws/) before committing.

---

## 1. What the app depends on

Moving the app means replacing the hosted services below, or keeping them.

| Dependency                            | Used for                                                                                       | Where in the code                                                                     |
| ------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **Vercel**                            | Hosting Next.js (pages, server actions, API routes, middleware)                                | whole app                                                                             |
| **Vercel Domains API**                | Registering each clinic subdomain `{slug}.clinica-ai.nusuqai.com` (Hobby plan has no wildcard) | `lib/vercel/domains.ts`, `server/actions/clinics.ts`                                  |
| **Supabase Postgres**                 | Main database (via Prisma)                                                                     | `prisma/`                                                                             |
| **Accounts and sign-in**              | Our own, served by the API ([auth.md](auth.md))                                                | `apps/api/src/auth/`                                                                  |
| **File storage (S3-compatible)**      | Patient media, voice notes, attachments, clinic logos ([storage.md](storage.md))               | `packages/core/src/lib/storage.ts`                                                    |
| **Live inbox**                        | Postgres LISTEN/NOTIFY, streamed by the API                                                    | `apps/api/src/realtime/`                                                              |
| **Inbox RLS**                         | Row-level security on messages/conversations (uses `auth.uid()`)                               | `prisma/migrations/20261117000002_*` (skipped automatically on non-Supabase Postgres) |
| **`pg_cron` + `pg_net` + vault**      | Message debounce: calls `/api/cron/process-debounce` every 15 s                                | `prisma/sql/debounce-pgcron.sql`                                                      |
| **Inngest Cloud**                     | Background jobs (e.g. WhatsApp history sync)                                                   | `app/api/inngest/route.ts`, `lib/inngest/`                                            |
| **Evolution API**                     | Unofficial WhatsApp (WhatsApp Web sockets). Already self-hosted with Docker + Caddy            | `docker/evolution/`                                                                   |
| OpenAI, Resend, LangSmith, Meta Graph | External APIs                                                                                  | not affected by the hosting choice                                                    |

> **Updated Dec 2026:** auth, files and the live inbox no longer use Supabase, only the
> database does. The options below were written before that, so where they mention
> Supabase Auth, Storage or Realtime, that work is done.

---

## 2. Options at a glance

|       | Option                                                                                            | Frontend         | Backend                | Database / Auth                  | Code changes                 | ~Monthly cost (production)  |
| ----- | ------------------------------------------------------------------------------------------------- | ---------------- | ---------------------- | -------------------------------- | ---------------------------- | --------------------------- |
| **A** | Current setup                                                                                     | Vercel           | Vercel (Next.js)       | Supabase                         | none                         | $45 + Evolution VPS         |
| **B** | Next.js on EC2, keep Supabase                                                                     | EC2              | EC2 (Next.js)          | Supabase                         | small                        | ~$65–100                    |
| **C** | All on one EC2 (self-hosted Supabase)                                                             | EC2              | EC2 (Next.js)          | Supabase in Docker               | small                        | ~$140–155                   |
| **D** | AWS managed services                                                                              | ECS / App Runner | ECS / App Runner       | RDS + Cognito + S3               | **large**                    | ~$145–220                   |
| **E** | NestJS backend on AWS                                                                             | Vercel           | EC2 (NestJS)           | Supabase                         | **large (rewrite)**          | ~$85–115                    |
| **F** | All on AWS: NestJS + self-hosted Supabase                                                         | EC2 (Next.js)    | EC2 (NestJS)           | Supabase in Docker               | **large (rewrite)**          | ~$145–190                   |
| **G** | Hybrid: Next.js + small NestJS worker                                                             | EC2 (Next.js)    | Next.js + Nest worker  | Supabase (hosted or self-hosted) | small → medium, gradual      | ~$100–170                   |
| **H** | Same as B/C/F on AWS Lightsail                                                                    | Lightsail        | Lightsail              | Supabase (hosted or self-hosted) | same as B/C/F                | ~$50–100                    |
| **I** | Non-AWS VPS (Hetzner / DigitalOcean) + Coolify                                                    | VPS              | VPS                    | Supabase (hosted or self-hosted) | same as B/C/F                | ~$20–60                     |
| **J** | **Everything on AWS**: Next.js, NestJS, self-hosted Supabase, Evolution, self-hosted Inngest, SES | EC2 / Lightsail  | EC2 (NestJS + Inngest) | Supabase in Docker               | **largest** (F + ~1–2 weeks) | ~$150–240 (Lightsail ~$130) |

Each option is described below.

---

## 3. Option A: current setup (Vercel + Supabase + Evolution VPS)

```
Browser ──► Vercel (Next.js: UI + server actions + API routes)
                 │
                 ├──► Supabase (Postgres, Auth, Storage, Realtime, pg_cron)
                 └──► Evolution VPS (Docker + Caddy) ◄── WhatsApp
```

**Pros:** no servers to manage for the app. Supabase handles backups and updates.
**Cons:**

- **Vercel Hobby is for non-commercial use only.** A paid clinic SaaS needs **Pro ($20/mo)**.
- Hobby has no wildcard domains, so each clinic subdomain is registered through the API.
- Serverless time limits (`maxDuration = 300`) apply to Inngest and debounce routes.
- **Supabase Free is not suitable for production patient data:** the project pauses after 1 week inactive, there are no backups, and it has 500 MB DB / 1 GB storage. Use **Pro ($25/mo)**.

| Item          | $/mo                |
| ------------- | ------------------- |
| Vercel Pro    | 20                  |
| Supabase Pro  | 25                  |
| Evolution VPS | depends on provider |

---

## 4. Option B: Next.js on EC2, keep Supabase

Run the existing Next.js app as a normal Node server (`next start` in Docker) on
EC2 next to Evolution. Supabase stays as it is.

```
Browser ──► EC2: Caddy ──► Next.js container
                     └──► Evolution container (+ its Postgres/Redis)
Next.js ──► Supabase (Postgres, Auth, Storage, Realtime, pg_cron)
```

**Pros:** smallest change that leaves Vercel. No serverless time limits. Wildcard
subdomains become easy. **Cons:** you patch, monitor and back up the server.

**Changes:**

1. `next.config.ts`: add `output: "standalone"` and a `Dockerfile` for the app.
2. Add the app service to the Evolution compose file (or a new one) behind Caddy.
3. DNS: `*.clinica-ai.nusuqai.com` A record → EC2. Wildcard TLS via Caddy's
   DNS-01 challenge (Route 53 / Cloudflare plugin), or an ALB with a free ACM
   wildcard certificate.
4. Stop using the Vercel Domains API: leave `VERCEL_API_TOKEN` / `VERCEL_PROJECT_ID`
   unset. `registerClinicDomain()` then returns `skipped`, and the wildcard DNS covers new clinics.
5. Update URLs: `APP_URL`, `EVOLUTION_WEBHOOK_BASE_URL`, the `debounce_url` vault
   secret, the Meta webhook URL, the Inngest app URL, and the Supabase Auth redirect URLs.
6. Put the EC2 machine in the **same region as the Supabase project**.

| Item                                             | $/mo                                    |
| ------------------------------------------------ | --------------------------------------- |
| EC2 t3.large (2 vCPU, 8 GB): Next.js + Evolution | ~60                                     |
| EBS gp3 50 GB + snapshots                        | ~8                                      |
| Public IPv4 + data transfer                      | ~5–10                                   |
| Supabase Pro                                     | 25                                      |
| **Total**                                        | **~$100** (t3.medium 4 GB: ~$70, tight) |

---

## 5. Option C: everything on one EC2 (self-hosted Supabase)

Same as B, but the Supabase stack (Postgres, GoTrue auth, Storage, Realtime, Kong,
…) also runs in Docker on the same machine.

**Pros:** all data stays in your AWS account and region (useful for
data-residency requirements). Code changes are as small as in B: `pg_cron`,
`pg_net` and vault are included, so debounce works unchanged.
**Cons:** you operate Postgres and Supabase yourself (backups, upgrades, security).
The Supabase stack is about 10 containers and needs RAM. One machine is a single
point of failure.

**Extra steps on top of B:**

1. Deploy the official Supabase self-hosting Docker Compose and set its JWT secret and keys.
2. Migrate data: `pg_dump` the hosted project **including the `auth` schema** (users
   keep their passwords) → `pg_restore`. Copy the storage bucket objects.
3. Re-run `prisma/sql/debounce-pgcron.sql` with the new vault secrets.
4. Schedule DB backups to S3 (e.g. nightly `pg_dump` + EBS snapshots).

| Item                          | $/mo                                       |
| ----------------------------- | ------------------------------------------ |
| EC2 t3.xlarge (4 vCPU, 16 GB) | ~120                                       |
| EBS gp3 100 GB                | ~8                                         |
| Snapshots / S3 backups        | ~5–10                                      |
| Public IPv4 + data transfer   | ~5–15                                      |
| **Total**                     | **~$140–155** (t3.large 8 GB: ~$75, tight) |

---

## 6. Option D: AWS managed services

| Concern        | AWS service                                                                                                                            |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| App            | ECS Fargate or App Runner (Next.js container), or EC2                                                                                  |
| Evolution      | EC2 (needs long-lived sockets and persistent volumes)                                                                                  |
| Database       | RDS PostgreSQL (supports `pg_cron`, **not `pg_net`**)                                                                                  |
| Auth           | Cognito (or Auth.js / Better Auth on RDS)                                                                                              |
| Files          | S3 (+ CloudFront)                                                                                                                      |
| Realtime       | WebSockets/SSE in the app, API Gateway WebSockets, or AppSync                                                                          |
| Debounce timer | EventBridge Scheduler (minimum 1 min), or a small loop container calling the endpoint every 15 s (see `scripts/dev-debounce-cron.mjs`) |
| TLS / routing  | ALB + ACM wildcard certificate, Route 53                                                                                               |

**Pros:** most reliable and scalable, fewer servers for you to look after.
**Cons:** **Auth, Storage and Realtime have to be rewritten (about 2–4 weeks)**. Migrating
users from Supabase Auth to Cognito needs a migration trigger or forced password
resets. The inbox RLS no longer applies, so app-level permission checks are the only protection.

| Item                                      | $/mo                |
| ----------------------------------------- | ------------------- |
| EC2 t3.large (app + Evolution) or Fargate | ~60–70              |
| RDS db.t4g.medium + 50 GB (Single-AZ)     | ~60 (Multi-AZ ~120) |
| Application Load Balancer                 | ~20                 |
| S3 + Cognito (free tier < 10k users)      | ~2–5                |
| **Total**                                 | **~$145–220**       |

---

## 7. Option E: NestJS backend on AWS, Vercel frontend, Supabase

Split the app: Next.js keeps only the UI on Vercel, and a new **NestJS API** on EC2
holds all server logic. Supabase stays.

```
Browser ──► Vercel (Next.js UI only)
   │            └─ Supabase Auth login (cookies) + Realtime subscriptions
   └──────► api.clinica-ai.nusuqai.com ──► EC2 (NestJS + Evolution, Docker)
                                              ├─ Prisma ──► Supabase Postgres
                                              └─ service key ──► Supabase Storage
WhatsApp / Meta / Inngest webhooks ───────────► NestJS
Supabase pg_cron (debounce) ──────────────────► NestJS /cron/process-debounce
```

**Rewrite scope (current code):** 183 server actions in 20 files → REST
controllers + frontend fetch calls. 11 API routes → Nest controllers. Middleware
split between the frontend and Nest guards. Most of `server/`, `agent/` and `lib/`
(~27k lines) is plain TypeScript and can be reused. **Estimate: 1–2+ months.**

**How the pieces connect:**

- **Auth:** the frontend sends the Supabase access token as `Authorization: Bearer`.
  A Nest guard verifies it against the Supabase JWT keys (JWKS).
- **CORS:** allow `https://*.clinica-ai.nusuqai.com`.
- **Database:** Prisma uses the Supabase pooler for the app and the direct URL only for migrations.
- **Realtime:** stays on Supabase, so the frontend subscribes directly and the inbox RLS still applies.
- **Region:** EC2 in the same region as Supabase.

**What NestJS adds:** WebSocket gateways (could replace Supabase Realtime later),
BullMQ + Redis queues (could replace `pg_cron` debounce and Inngest), a clean API for
a future mobile app or third-party integrations.
**What it does not change:** the Supabase dependency, or hosting cost to any significant degree.

**Plan caveats:** Vercel Hobby is non-commercial only, so use **Vercel Pro ($20)**
or host the frontend on AWS Amplify / CloudFront + S3. Use **Supabase Pro ($25)** for production.

| Item                                   | $/mo                     |
| -------------------------------------- | ------------------------ |
| EC2 t3.medium (4 GB): Nest + Evolution | ~30 (t3.large 8 GB: ~60) |
| EBS 30–50 GB + snapshots, public IP    | ~10                      |
| Supabase Pro                           | 25                       |
| Vercel Pro                             | 20                       |
| **Total**                              | **~$85–115**             |

---

## 8. Option F: everything on AWS (NestJS backend + self-hosted Supabase)

Combines **C** and **E**: the Next.js UI, a NestJS API, a self-hosted Supabase and
Evolution all run in Docker on your own AWS account. No Vercel, no hosted Supabase.

```
              Route 53: clinica-ai.nusuqai.com, *.clinica-ai…, api., supabase., evolution.
                                          │
                                 Caddy (TLS, wildcard cert)
         ┌──────────────┬─────────────────┼──────────────────┐
         ▼              ▼                 ▼                  ▼
   Next.js (UI)    NestJS API       Supabase Kong       Evolution API
   *.clinica-ai…   api.…            supabase.…          evolution.…
         │              │                 │
         │              ├─ Prisma ────────┼─► Postgres (pg_cron, pg_net, vault)
         │              ├─ Storage ───────┼─► Supabase Storage ─► S3 bucket
         │              └─ Redis + BullMQ (debounce, history sync) [optional]
         └─ Auth login + Realtime ────────┘   GoTrue (Auth) · Realtime
```

### Server layout

| Setup                                             | Machines                                                                                                               | When                                                                                                     |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **F1: one machine**                               | t3.xlarge (16 GB): everything                                                                                          | Start / pilot, a few clinics                                                                             |
| **F2: two machines (recommended for production)** | **App:** t3.large (8 GB): Next.js + NestJS + Evolution + Redis<br>**Data:** t3.large (8 GB): Supabase stack + Postgres | Production. A busy app server can't starve the database, and each can be resized or restarted separately |

In F2 both machines share a private VPC subnet. Only Caddy (80/443) is public;
Postgres (5432) accepts connections **only** from the app server's security group.

### How the pieces connect

- **Auth:** the frontend logs in through `supabase.clinica-ai.nusuqai.com` (GoTrue),
  as it does now. It sends the access token to Nest as `Authorization: Bearer`. A Nest
  guard verifies it with the self-hosted `JWT_SECRET` (or JWKS if asymmetric keys are set up).
- **Database:** Nest uses Prisma over the private network. Use the pooler from the
  self-hosting stack (Supavisor) when connection counts grow.
- **Storage:** Nest uses the service role key. Point Supabase Storage at an **S3 bucket**
  so files don't live on the server disk.
- **Realtime:** the frontend subscribes through Kong, so the inbox RLS keeps working.
- **Debounce:** either keep `pg_cron` + `pg_net` and change `debounce_url` to Nest's
  private address (e.g. `http://10.0.1.10:3001/cron/process-debounce`), **or** move it into
  Nest as BullMQ delayed jobs on Redis (cleaner: no database→HTTP calls).
- **Background jobs:** keep Inngest Cloud (point it at `api.…/inngest`) or move them to
  BullMQ. With BullMQ, the only outside services left are OpenAI, Resend, LangSmith and Meta.
- **Clinic subdomains:** wildcard DNS + wildcard certificate (Caddy DNS-01 with Route 53),
  so `lib/vercel/domains.ts` is no longer needed.

### Step-by-step plan

| Phase                                     | Work                                                                                                                                                                                                                                                                                         | Rough time         |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| **0. Infra**                              | AWS account, VPC, security groups, Route 53 zone, EC2 machine(s), Docker, Caddy with wildcard cert, S3 buckets for storage + backups                                                                                                                                                         | 2–4 days           |
| **1. Self-hosted Supabase (staging)**     | Deploy the Supabase compose stack; set `JWT_SECRET`, anon and service keys; SMTP (Resend) for auth emails; Storage → S3. Restore a copy of production (`pg_dump` incl. the `auth` and `storage` schemas), copy bucket objects, run `debounce-pgcron.sql`                                     | 3–5 days           |
| **2. Run the current Next.js against it** | Point the existing app at the self-hosted Supabase in staging and test everything. This proves the data layer before any rewrite                                                                                                                                                             | 2–3 days           |
| **3. NestJS skeleton**                    | Monorepo (`apps/web`, `apps/api`, shared `packages/` for the Prisma schema, agent and types), Supabase JWT guard, clinic/role guards, CORS for `*.clinica-ai.nusuqai.com`, Dockerfiles, health checks                                                                                        | ~1 week            |
| **4. Move the backend module by module**  | Webhooks first (Evolution, Meta, cron, Inngest), then the agent runner, then the 183 server actions grouped by area (clinics, patients, appointments, inbox, AI credit, users…). The frontend switches each feature from server action → API call; both run side by side until done          | 4–8 weeks          |
| **5. Production cutover**                 | Freeze writes, final `pg_dump`/restore + storage sync, switch DNS (lower the TTL a day before), update the Meta webhook, Inngest URL, `EVOLUTION_WEBHOOK_BASE_URL` and auth redirect URLs. Move the Evolution volumes (`evolution_instances`, `evolution_pg`) so clinics' phones stay linked | 1 day + monitoring |
| **6. Hardening**                          | Nightly `pg_dump` → S3 + EBS snapshots, **a tested restore**, CloudWatch agent / uptime alerts, log rotation, automatic security updates, SSH closed (SSM Session Manager)                                                                                                                   | 2–3 days           |

**Total: about 2–3 months**, mostly phase 4. Phases 0–2 can go live on their own
first (that is Option C), with the NestJS work (phases 3–4) continuing on top.

### Monthly cost

| Item                           | F1: one machine | F2: two machines |
| ------------------------------ | --------------- | ---------------- |
| EC2 app                        | t3.xlarge ~$120 | t3.large ~$60    |
| EC2 data (Supabase)            | —               | t3.large ~$60    |
| EBS gp3 (100 GB / 50 + 100 GB) | ~$8             | ~$12             |
| S3 (media + backups)           | ~$3–10          | ~$3–10           |
| EBS snapshots                  | ~$5             | ~$10             |
| Public IPv4 + data transfer    | ~$5–15          | ~$8–20           |
| CloudWatch (basic alarms/logs) | ~$3–5           | ~$5–10           |
| **Total**                      | **≈ $145–165**  | **≈ $160–190**   |

Optional extras: a staging copy on a t3.medium (~$35/mo). A 1-year Savings Plan cuts EC2 by ~30–40%.

### Pros and cons

**Pros:** all patient data in one AWS account and region (data residency, compliance);
no plan limits (domains, serverless time, Supabase quotas); a proper API for mobile
apps and integrations; a fixed, predictable cost as clinics grow.
**Cons:** the largest effort (rewrite + migration), and **you become the database
admin**: Postgres and Supabase upgrades, backups and restores, security patches, and
being on call when a server goes down. Budget ongoing time for this, or a DevOps contractor.

---

## 9. Option G: hybrid, Next.js stays full-stack + a small NestJS worker

Instead of rewriting 183 server actions, keep Next.js as it is (Option B or C) and
add a **small NestJS (or plain Node) service** beside it for the jobs serverless
handles badly. Move more into it only when there's a real need.

```
Browser ──► Next.js (UI + server actions, unchanged)  ──► Supabase
                                                        ▲
WhatsApp / Meta webhooks ──► NestJS worker ─────────────┤
                              ├─ BullMQ + Redis: debounce, history sync, reminders
                              ├─ WebSocket gateway (optional, later)
                              └─ public API for mobile / integrations (later)
```

**What moves to the worker first:** the webhooks (Evolution, Meta), the debounce
processor (BullMQ delayed jobs instead of `pg_cron` + `pg_net`), and the Inngest jobs.
They share code with Next.js through a shared package (`server/`, `agent/`, Prisma).

**Pros:** NestJS benefits (queues, long-running jobs, a real API) **without stopping
feature work**; low risk because each step is small; works with hosted or self-hosted Supabase.
**Cons:** two backends for a while, so the shared code must be organized carefully (a monorepo).

| Item                                                                         | $/mo                                              |
| ---------------------------------------------------------------------------- | ------------------------------------------------- |
| EC2 t3.large: Next.js + Nest worker + Redis + Evolution                      | ~60                                               |
| EBS + snapshots + public IP                                                  | ~15                                               |
| Supabase Pro (hosted) **or** self-hosted (+ ~$60 for a t3.large data server) | 25 / ~70                                          |
| **Total**                                                                    | **~$100 (hosted Supabase) – ~$170 (self-hosted)** |

---

## 10. Option H: the same setups on AWS Lightsail (cheaper AWS)

Lightsail is AWS's simple VPS product: fixed monthly price that **includes the disk,
a public IP and a data transfer allowance**. It runs the same Docker Compose setups as
B, C, F or G.

| Lightsail bundle (Linux)    | Roughly | Fits                                                |
| --------------------------- | ------- | --------------------------------------------------- |
| 4 GB / 2 vCPU / 80 GB SSD   | ~$24    | B or E backend (Next.js or Nest + Evolution), small |
| 8 GB / 2 vCPU / 160 GB SSD  | ~$44    | B / G comfortably, C tight                          |
| 16 GB / 4 vCPU / 320 GB SSD | ~$84    | C or F (one machine)                                |

Add snapshots (~$0.05/GB-month), and Supabase Pro ($25) if Supabase stays hosted.

**Pros:** often **40–50% cheaper** than the equivalent EC2 + EBS + IP + transfer; simple
billing; still inside AWS (same regions incl. the Middle East depending on availability, and
it can connect to a VPC, S3 or RDS later).
**Cons:** "burstable" CPU: sustained high CPU gets throttled; fewer options (no
autoscaling, limited instance types). Moving to EC2 later is possible via snapshot export.

**Totals:** B/G ≈ **$50–70** (incl. Supabase Pro) · C/F on one machine ≈ **$90–100**.

---

## 11. Option I: non-AWS VPS (Hetzner, DigitalOcean…) with Coolify

The same Docker setups on a cheaper VPS provider, optionally managed with
**[Coolify](https://coolify.io)** (open-source, self-hosted "Vercel-like" panel: deploy on
git push, preview environments, automatic HTTPS including **wildcard domains**, one-click
Supabase, backups to S3). Dokploy is a similar alternative.

| Provider (approx.) | 8 GB RAM | 16 GB RAM | Notes                                                     |
| ------------------ | -------- | --------- | --------------------------------------------------------- |
| Hetzner Cloud      | ~€10–20  | ~€20–35   | Cheapest; data centers in Germany, Finland, US, Singapore |
| DigitalOcean       | ~$48     | ~$96      | Simple; has managed Postgres too                          |

**Pros:** by far the **lowest cost** (Option C/F for ~$20–60/mo); Coolify gives a
Vercel-like workflow without Vercel's limits.
**Cons:** not AWS: **no Middle East regions** (matters if patient data must stay in
the region); support and compliance certifications are lighter; you still run the servers.

---

### Not recommended yet: Kubernetes (EKS)

EKS adds ~$73/mo for the control plane alone, plus nodes, load balancers and a lot of
ops knowledge. It only pays off with many services, multiple teams or heavy autoscaling.
Revisit after the product outgrows one or two servers.

---

## 12. Option J: everything on AWS (one provider for all services)

Option F, plus **Inngest self-hosted** and **email on Amazon SES**, so all hosting,
data and email are billed and run inside one AWS account.

### Where each service runs

| Service                           | Today              | On AWS                                                                                          |
| --------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------- |
| Frontend (Next.js)                | Vercel             | EC2 container                                                                                   |
| Backend (NestJS)                  | Next.js on Vercel  | EC2 container                                                                                   |
| Database, Auth, Storage, Realtime | Supabase Cloud     | Self-hosted Supabase on EC2, Storage files in **S3**                                            |
| Background jobs                   | Inngest Cloud      | **Self-hosted Inngest** (`inngest/inngest` Docker image, `inngest start` with Postgres + Redis) |
| WhatsApp (unofficial)             | Evolution on a VPS | Evolution on EC2                                                                                |
| Email (auth + transactional)      | Resend             | **Amazon SES**                                                                                  |
| DNS + certificates                | registrar / Vercel | **Route 53** + Caddy wildcard cert (or ALB + ACM)                                               |
| Secrets                           | Vercel env vars    | **SSM Parameter Store** (free) or Secrets Manager                                               |
| Container images                  | —                  | **ECR**                                                                                         |
| Backups                           | Supabase           | **AWS Backup** (EBS snapshots) + nightly `pg_dump` → S3                                         |
| Logs / alerts                     | Vercel             | **CloudWatch**                                                                                  |
| Deploys                           | Vercel git push    | GitHub Actions → ECR → `docker compose pull && up -d` (via SSM Run Command)                     |

### Can't be moved to AWS (external by nature)

- **Meta WhatsApp Cloud API** and WhatsApp itself: only the webhook receiver is on AWS.
- **OpenAI** (chat, Whisper transcription, TTS, vision). Optional: switch to **Amazon Bedrock**
  (Claude models for chat/vision, Amazon Transcribe for voice notes, Polly for TTS, all with Arabic
  support). That is a separate project: the agent's LangChain model setup, the transcription
  and TTS code, and prompt re-testing.
- **LangSmith** (tracing). Self-hosted alternative on AWS: **Langfuse** (open-source, Docker).

### Server layout

```
                     Route 53 ─► Caddy (wildcard TLS)  [only public entry, 80/443]
                                    │
   ┌──────── App server ────────────┼──────────┐   ┌──── Data server ────────┐
   │ Next.js   NestJS API           │          │   │ Supabase stack          │
   │ Inngest server   Redis         │          │──►│ (Postgres, GoTrue,      │
   └────────────────────────────────┘          │   │  Storage, Realtime,     │
   ┌──────── WhatsApp server ───────┐          │   │  Kong, Supavisor)       │
   │ Evolution + its Postgres/Redis │◄─────────┘   └──────────┬──────────────┘
   └────────────────────────────────┘                         ▼
                 SES (email) · S3 (files, backups) · CloudWatch · SSM · ECR
```

| Stage                        | Machines                                                                                                                                                                                                                    |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Start / pilot**            | 1 × t3.xlarge (16 GB): everything                                                                                                                                                                                           |
| **Production (recommended)** | **App:** t3.large (8 GB): Next.js, NestJS, Inngest, Redis<br>**Data:** t3.large (8 GB): Supabase + Postgres<br>**WhatsApp:** t3.medium (4 GB): Evolution, kept separate so a WhatsApp issue or restart can't affect the app |

All three in one VPC: only Caddy is public; Postgres, Redis, Inngest and Evolution's
admin are reachable on the private network only.

### What changes in the code (on top of Option F)

1. **Inngest self-hosted:** run the `inngest/inngest` container with
   `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`, a Postgres URI (its own database) and
   Redis. Point the app at it with `INNGEST_BASE_URL=http://inngest:8288` and register
   the app's `/inngest` endpoint. The functions in `lib/inngest/functions/` stay the same.
   Check the self-hosting docs for SDK v4 settings. (Alternative: replace Inngest with
   BullMQ in NestJS, one less service to run.)
2. **Email → SES:** replace the Resend client in `lib/email/resend.ts` (the only file
   that talks to Resend) with the SES SDK or SES SMTP. Verify the domain (DKIM, SPF, DMARC),
   and **request production access** (new SES accounts start in a sandbox that only sends
   to verified addresses). Point self-hosted Supabase Auth's SMTP settings at SES too.
3. **Storage:** configure Supabase Storage's S3 backend.
4. **Debounce:** keep `pg_cron` + `pg_net` against Nest's private address, or move it to
   Inngest/BullMQ.

### Step-by-step plan

| Phase                                             | Work                                                                                                                                        | Rough time         |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| 0. Infra                                          | AWS account (MFA, billing alerts), VPC, security groups, Route 53, 1–3 EC2 machines, ECR, SSM parameters, S3 buckets, Caddy + wildcard cert | 3–5 days           |
| 1. SES                                            | Domain verification, production access request (can take ~1 day), switch `lib/email/resend.ts`                                              | 1–2 days           |
| 2. Self-hosted Supabase (staging)                 | As in Option F, phase 1, with SMTP = SES and Storage = S3                                                                                   | 3–5 days           |
| 3. Current app on AWS                             | Next.js + self-hosted Inngest + Evolution against staging Supabase; full test                                                               | 3–4 days           |
| 4. **Go live** (this is Option C + Inngest + SES) | Data migration + DNS cutover; Hobby/Supabase/Inngest/Resend can be cancelled after a safe period                                            | 1 day + monitoring |
| 5. NestJS                                         | Option F phases 3–4: skeleton, then move the backend module by module                                                                       | 5–9 weeks          |
| 6. Hardening                                      | AWS Backup plans, tested restore, CloudWatch alarms (CPU, disk, memory, 5xx, health checks), log retention, patching routine                | 3–4 days           |

**Total: about 2.5–3.5 months.** After phase 4 (~3–4 weeks) everything already runs
on AWS; the NestJS rewrite continues afterwards without another migration.

### Monthly cost

| Item                   | One machine (start)            | Three machines (production)           | Lightsail, production    |
| ---------------------- | ------------------------------ | ------------------------------------- | ------------------------ |
| Compute                | t3.xlarge ~$120                | t3.large + t3.large + t3.medium ~$150 | 8 GB + 8 GB + 4 GB ~$112 |
| Disks (EBS gp3)        | ~$8                            | ~$20                                  | included                 |
| Public IPv4            | ~$4                            | ~$4 (only Caddy public)               | included                 |
| Data transfer out      | ~$5–10                         | ~$5–15                                | mostly included          |
| S3 (files + backups)   | ~$5–10                         | ~$5–10                                | ~$5–10                   |
| Snapshots / AWS Backup | ~$5                            | ~$10–15                               | ~$10                     |
| SES                    | ~$1 (≈ $0.10 per 1,000 emails) | ~$1                                   | ~$1                      |
| Route 53               | ~$1                            | ~$1                                   | ~$1                      |
| CloudWatch             | ~$3–5                          | ~$10                                  | ~$5                      |
| ECR, SSM               | ~$1                            | ~$1                                   | ~$1                      |
| **Total**              | **≈ $155–170**                 | **≈ $210–240**                        | **≈ $135–145**           |

Not included: OpenAI (or Bedrock) usage, which depends on message volume; Meta WhatsApp
conversation fees; an optional staging server (~$35); an optional ALB (~$20).
A 1-year Savings Plan cuts EC2 by ~30–40% (production ≈ $160).

**What you no longer pay:** Vercel Pro ($20), Supabase Pro ($25+), Inngest paid tiers,
Resend paid tiers, and the separate Evolution VPS.

### Pros and cons

**Pros:** one provider, one bill, one place for security and compliance (all patient
data, files, backups and emails in your AWS region, including Middle East regions); no plan
limits anywhere; easy to add AWS services later (Bedrock, RDS, autoscaling).
**Cons:** the most services you have to run yourself (Supabase, Inngest, Evolution,
Redis, Caddy); you own upgrades, backups, monitoring and incidents for all of them. Plan
for regular maintenance time, a runbook, and ideally a DevOps person on call.

---

## 13. Which one to choose

| If your goal is…                                                               | Choose                                                        |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| Ship fast, least ops work                                                      | **A** (upgrade to Vercel Pro + Supabase Pro)                  |
| Leave Vercel / wildcard subdomains / no serverless limits, minimal code change | **B**                                                         |
| Keep all patient data in your own AWS account and region                       | **C** (or **D** long-term)                                    |
| Enterprise reliability, autoscaling, managed backups                           | **D**                                                         |
| A standalone API for mobile apps / integrations                                | **E**, done gradually (see below)                             |
| Everything in your own AWS account **and** a NestJS API                        | **F** (go live with C first, then do the Nest rewrite on top) |
| NestJS benefits without stopping feature work                                  | **G**                                                         |
| Stay on AWS but pay less                                                       | **H** (Lightsail)                                             |
| Lowest possible cost, region doesn't matter                                    | **I** (Hetzner + Coolify)                                     |
| Every service on AWS, one provider and one bill                                | **J**                                                         |

### Side-by-side comparison

|       | Cost/mo                     | Effort         | Ops work for you | Data in your own account | Fits a NestJS future |
| ----- | --------------------------- | -------------- | ---------------- | ------------------------ | -------------------- |
| **A** | ~$45 + VPS                  | none           | low              | no                       | no                   |
| **B** | ~$70–100                    | small          | medium           | no (DB on Supabase)      | via G                |
| **C** | ~$140–155                   | small          | high             | **yes**                  | via G or F           |
| **D** | ~$145–220                   | large          | medium           | **yes**                  | yes                  |
| **E** | ~$85–115                    | large          | medium           | no                       | **yes**              |
| **F** | ~$145–190                   | **largest**    | high             | **yes**                  | **yes**              |
| **G** | ~$100–170                   | small → medium | medium–high      | optional                 | **yes (gradually)**  |
| **H** | ~$50–100                    | same as B/C/F  | same as B/C/F    | optional                 | yes                  |
| **I** | ~$20–60                     | same as B/C/F  | medium–high      | optional (non-AWS)       | yes                  |
| **J** | ~$150–240 (Lightsail ~$135) | **largest**    | **highest**      | **yes, everything**      | **yes**              |

**Recommended path:** **B now** (on EC2, or on Lightsail via **H** to save money), then
**G**: add a small NestJS worker for webhooks, the debounce queue and background jobs.
Move to self-hosted Supabase (**C → F**) only if data residency or Supabase costs require it,
and do the full NestJS rewrite only when a mobile app or public API needs it.

---

## 14. Migration checklist (any option leaving Vercel)

- [ ] Dockerfile + `output: "standalone"` for Next.js (or a Nest Dockerfile)
- [ ] Compose file / ECS task definitions; Caddy or ALB in front
- [ ] DNS: root domain, `*.clinica-ai.nusuqai.com`, `api.` (E, F), `supabase.` (C, F), Evolution domain
- [ ] Wildcard TLS certificate
- [ ] Env vars moved to the server (SSM Parameter Store / Secrets Manager or `.env` with `chmod 600`)
- [ ] `prisma migrate deploy` in the release step
- [ ] Update `APP_URL`, `EVOLUTION_WEBHOOK_BASE_URL`, `debounce_url` vault secret
- [ ] Update the Meta webhook URL, Inngest app URL, Supabase Auth redirect URLs
- [ ] Back up the Evolution volumes (`evolution_instances`, `evolution_pg`); losing them logs every clinic's phone out
- [ ] Database backups + a tested restore
- [ ] Monitoring: CloudWatch agent / uptime checks, log rotation, disk alerts
- [ ] Security groups: only 80/443 public, SSH restricted (or SSM Session Manager)
- [ ] Automatic OS security updates; Docker image update routine
