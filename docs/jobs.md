# Background jobs and webhooks

Everything that isn't an answer to a click runs in the API as a [BullMQ](https://docs.bullmq.io)
job on Redis: WhatsApp messages, AI replies, appointment reminders, history imports, team
alerts. The code is in `apps/api/src/modules/jobs/`; the rules it calls are in `packages/core`.

**Postgres is the record of what is due, and Redis only schedules it.** If Redis is
emptied, the sweeps find the work again. The one exception is a WhatsApp message that was
received but not saved yet, which is why Redis must write to disk (see
[Redis](#redis)).

## From a WhatsApp message to a reply

1. Meta or Evolution posts to `/api/meta/whatsapp/webhook/:token` or
   `/api/evolution/webhook/:token`. The token in the URL says which number it is.
2. The webhook puts the message on `inbound` and answers 200. If Redis can't take it, the
   answer is 503 and the provider sends it again later.
3. A worker saves the message and sets when the reply is due: the clinic's
   `debounceSeconds` after the patient's **last** message, so a burst gets one reply.
4. A delayed job on `replies` answers at that time. A failed send is repeated without
   asking the AI (or charging) again.

Messages from one person are handled one after another, and so are the replies in one
conversation. This order is kept **inside one process**: run a single API container. With
two, nothing is lost or sent twice, but messages could be saved out of order.

## Queues

| Queue         | One job is                                                                                 | If it fails                                                          |
| ------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `inbound`     | one WhatsApp event: a message, a delivery status, a phone linked or lost, "no more offers" | 5 tries, then kept 7 days to look at                                 |
| `replies`     | one conversation whose reply is due                                                        | `DEBOUNCE_MAX_RETRIES` tries, then escalated to the team             |
| `transcripts` | one voice note from staff to write down                                                    | 3 tries, then marked failed                                          |
| `automations` | one reminder, feedback or follow-up message                                                | 3 tries, then again on the next sweep                                |
| `history`     | one number's history import; one at a time per clinic                                      | 3 tries, then marked failed; staff can continue it from where it was |

Automations are sent 3 seconds apart within a clinic (20 a minute), to stay inside
WhatsApp's limits.

## Sweeps

| Sweep                | Every  | Does                                                                                                     |
| -------------------- | ------ | -------------------------------------------------------------------------------------------------------- |
| `sweep-history`      | 10 s   | starts imports that staff asked for, and those a restart cut short                                       |
| `sweep-campaigns`    | 10 s   | starts scheduled campaigns, and sends one message from each number that is due (`docs/bulk-messages.md`) |
| `sweep-replies`      | 30 s   | replies whose job was lost                                                                               |
| `sweep-alerts`       | 1 min  | grouped WhatsApp alerts to the team                                                                      |
| `sweep-reports`      | 1 min  | scheduled data reports                                                                                   |
| `sweep-appointments` | 15 min | no-shows, expired packages, and the messages now due                                                     |
| `sweep-housekeeping` | 1 h    | deletes old sessions, codes, delivered alerts, reports and confirmations; transcripts whose job was lost |

## Adding a job

- Decide in Postgres whether something is due and whether it was done. A job can run twice
  (a crash, a retry), so check again before acting and record it after.
- Give it a `jobId` made from what it is about: adding the same id twice does nothing.
  BullMQ forbids `:` in ids.
- Put ids in job data, never tokens or passwords.
- Only the API talks to Redis. The web app changes a row and a sweep picks it up.

## Redis

Locally: `npm run redis:up` (port 6380), then `REDIS_URL=redis://localhost:6380`. In
production, run it beside the API, not open to the internet, with these two settings:

- `--appendonly yes`: a received message survives a restart.
- `--maxmemory-policy noeviction`: with any other policy, a full Redis silently drops jobs.

| Variable       | Meaning                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------- |
| `REDIS_URL`    | Required by the API.                                                                                          |
| `REDIS_PREFIX` | Environments sharing one Redis need one each, or they run each other's jobs. Default `clinica`.               |
| `JOBS_ENABLED` | `false`: this server runs no jobs. `npm run api:prod` sets it, so your computer never messages real patients. |

On shutdown the API waits up to 100 seconds for running replies. Give its container
`stop_grace_period: 2m`, or Docker kills it after 10 seconds. A reply cut off anyway is
picked up again after 5 minutes.

## Going live

The old schedulers and this one must not run together: both would send team alerts,
and campaigns at twice their pace.

1. Start Redis and set the API's variables (`.env.example`). `OPENAI_API_KEY`,
   `WHATSAPP_TOKEN_ENC_KEY`, `S3_*` and, for WhatsApp Web numbers, `EVOLUTION_*` must be the
   same as the web app's.
2. In the hosted database, stop the old schedule:

   ```sql
   select cron.unschedule(jobname) from cron.job
   where jobname in ('debounce-processor', 'staff-alerts-sweep', 'campaign-sender',
                     'purge-cron-history');
   ```

3. Deploy the API, then the web app. Messages arriving in between wait in Postgres or are
   sent again by WhatsApp. The webhook addresses don't change, so nothing has to be edited
   at Meta or Evolution.
4. Remove the app from Inngest, and `INNGEST_*`, `CRON_SECRET` and `DEBOUNCE_BATCH` from the
   environment.

If a proxy sits in front of the API instead of Next's rewrites, it must allow answers that
take 2 minutes on `/api/agent` (the website chat) and uploads of 26 MB (voice messages).
