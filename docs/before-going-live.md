# Before going live on AWS

What is left to do or decide, as of 2026-12-30. Nothing here is built yet unless it says so.

## Security

### Already in place

- Every API route needs an access rule; one without a rule is refused (`docs/api.md`).
- The API checks the user, their clinic and their permissions on every protected request.
- The session cookie can't be read by JavaScript, and writes from another site are refused.
- Passwords, sessions, emailed codes and links are stored hashed.
- Private files open only through links that expire after 10 minutes (`docs/storage.md`).
- Limits on: login, sign-up, password reset, sending a code again, the new clinic form.

### To add

- [ ] **Limit the public AI chat** (`POST /api/agent/chat` and `/api/agent/voice`). Visitors use
      it without signing in, so anyone could run up the OpenAI bill. The most important one.
- [ ] A general limit on all other routes. Leave room for the WhatsApp webhooks, which arrive
      in bursts.
- [ ] Standard security headers on the web app and the API.
- [ ] Swagger, in development only. On live it would be a map of the API for attackers.
- [ ] Meta's signature check on the official WhatsApp webhook. Today a long secret address is
      the only protection. It needs each clinic's app secret, which we don't collect yet.

### On AWS

- [ ] Only the web server (ports 80 and 443) is public. The API, Postgres and Redis are not.
- [ ] The web server sets `X-Forwarded-For` and `X-Forwarded-Host` itself and drops what the
      client sent. The limits and the choice of clinic rely on them.
- [ ] HTTPS everywhere, including every clinic's subdomain.
- [ ] Real keys are kept out of git, and are different from the local ones.
- [ ] Optional: AWS WAF or Cloudflare in front, against bots and attacks.

## Deployment

- [ ] Docker images for the web app and the API (Node 24).
- [ ] Automatic deployment, which runs `prisma migrate deploy` on the new database.
- [ ] Clinic subdomains without Vercel. A new clinic's address is still registered through
      Vercel's API (`VERCEL_*`).
- [ ] Postgres 17 with automatic backups, and one restore tried.
- [ ] Redis with `appendonly yes` and `noeviction` (`docs/jobs.md`).
- [ ] One API container only, for now.
- [ ] S3: a private and a public bucket. Names are unique across all of AWS, so set
      `PATIENT_MEDIA_BUCKET` and `CLINIC_ASSETS_BUCKET`. Add the CORS rule. So far the storage
      code has only been tried on SeaweedFS, so test an upload and a download on real S3.
- [ ] Amazon SES in place of Resend, with the domain verified and out of the sandbox.
- [ ] Update `docs/deploy.md`, which still describes the older options.

## Moving the data

Tried on local data on 2026-12-30: 84,628 rows, all identical to the converted copy.

- [ ] Rehearse on a copy of the live data, with `npm run db:move:prod` without `--apply`. It only
      reads Supabase. Note the time it takes and anything it refuses.
- [ ] See who gets split into several accounts: `npm run accounts:report:prod`.
- [ ] Rehearse the files with `npm run storage:copy:prod`, also without `--apply`.

`db:move` needs `SOURCE_DATABASE_URL` (Supabase, session connection on port 5432) and
`DIRECT_URL` (the new database) in `.env.prod`. **Never run `prisma:deploy` on Supabase.**

### Keeping the WhatsApp numbers connected

The numbers' settings move with the database. What else each kind needs:

- [ ] Both: the same `WHATSAPP_TOKEN_ENC_KEY` as live (it reads the saved Meta tokens), and the
      same domain, because the webhook addresses contain it. With a new domain, every number's
      webhook has to be changed.
- [ ] QR-code numbers: the login is **not** in our database. It is on the Evolution server, so
      leave that server running and set the same `EVOLUTION_API_URL` and `EVOLUTION_API_KEY`.
      Moving or splitting it is a separate job, for another day (below).
- [ ] Afterwards, send and receive a message on every number.

### Giving Clinica its own Evolution server

Today one Evolution on AWS serves two projects. A number's login is in **two** places, and it
needs both: the `Session` table (in `evolution_pg`) and a Redis key
`<prefix>:instance:<instance id>` (in `evolution_redis`). Seen on 2.3.7, on the local server;
check the real one first. The plan, not tried yet:

1. Try it with one test number first.
2. List Clinica's instances: `evolutionInstanceName` in our `whatsapp_configs`.
3. Stop the old Evolution and back up its three volumes (`evolution_pg`, `evolution_redis`,
   `evolution_instances`).
4. Copy all three to the new server. Same Evolution version, same `CACHE_REDIS_PREFIX_KEY`.
5. **Before starting the new Evolution**, delete the other project's instances from the copy, in
   both the database and Redis.
6. Delete Clinica's instances from the old one, also in the database and Redis while it is
   stopped. **Never with Evolution's logout or delete**: that unlinks the phone.
7. Start both. Every number must show as connected, on one server only.
8. Set the new `EVOLUTION_API_URL` and `EVOLUTION_API_KEY`, and test a message on each number.

### On the day

1. Tell the clinics. Everyone signs in again, with the same password.
2. Stop the old site and its jobs, including `campaign-sender` (`docs/jobs.md`).
3. Move the database: `npm run db:move:prod -- --apply`.
4. Copy the files, then repoint the logos (`docs/storage.md`).
5. Start the new site. Check signing in, the inbox, a booking and an old voice note.
6. Point the domain and the WhatsApp webhooks at it. Send and receive a real message.
7. Keep Supabase untouched as the backup until everyone is sure.

## Not tested yet

- [ ] Sending and receiving real WhatsApp messages on the new version
- [ ] AI replies and voice transcription
- [ ] Emails
- [ ] An encrypted connection to a remote database
