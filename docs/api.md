# Moving server actions to the API

NestJS becomes the whole backend and Next.js only the frontend, one area at a time. A
server action that has moved does two things: call the API, and refresh the pages that show
the result.

```
button → server action (apps/web/server/actions) → API route (apps/api/src) → service (packages/core)
```

## Progress

| Area                                                          | API routes                                                                                          | State   |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------- |
| Catalog, offers, packages                                     | `/api/catalog`, `/api/offers`, `/api/patient-packages`                                              | moved   |
| Team and roles                                                | `/api/team`                                                                                         | moved   |
| AI settings                                                   | `/api/ai-settings`                                                                                  | moved   |
| Quick replies, with their images                              | `/api/quick-replies`                                                                                | moved   |
| Inbox: conversations, replies, notes, reminders, files        | `/api/inbox`                                                                                        | moved   |
| Dashboard: doctors, schedules, appointments, patients, clinic | `/api/doctors`, `/api/appointments`, `/api/patients`, `/api/clinic`, `/api/knowledge`               | moved   |
| The doctor's own dashboard                                    | `/api/doctor`                                                                                       | moved   |
| Treatment records, visit files, finishing a visit             | `/api/appointments/:id/{record,attachments,completion}`, `/api/medical-records`, `/api/attachments` | moved   |
| Operations, with their files                                  | `/api/operations`, `/api/operation-{checklist,payments,attachments}`                                | moved   |
| The clinic's website: doctors, who provides a service         | `/api/site`                                                                                         | moved   |
| Booking: services, free times, prices                         | `/api/booking`                                                                                      | moved   |
| The patient: booking, history, profile, packages              | `/api/my`, `/api/patients/:id/health-answers`                                                       | moved   |
| Chat history                                                  | `/api/agent/messages`, `/api/agent/staff/messages`, `/api/agent/guest/:id/messages`                 | moved   |
| WhatsApp numbers, Meta templates, reminders                   | `/api/whatsapp`                                                                                     | moved   |
| Patient-data export, daily report                             | `/api/exports`                                                                                      | moved   |
| Team assistant                                                | `/api/team-assistant`                                                                               | moved   |
| Platform console                                              | `/api/platform`, `/api/clinic-requests`                                                             | moved   |
| Pages that read the database themselves                       |                                                                                                     | in Next |

## Layout of `apps/api/src`

```
main.ts, bootstrap.ts     start-up; the tests share bootstrap.ts
app.module.ts             core + the feature modules
config/                   the environment, checked at start
core/                     what every area builds on; never imports from modules/
  database/               the Prisma client
  http/                   errors, request log, ZodPipe, @Id(), unwrap
  queue/, redis/          adding background jobs
  realtime/               the live event stream
modules/                  one folder per area: its module, controllers and tests
  index.ts                the list of them
  auth/                   signing in, and the access decorators
  jobs/                   running the background jobs
testing/                  shared by the tests
```

The services are still in `packages/core`, because pages and actions in the web app import
them. Once an area has no such import left, its services can move into its module.

## Moving one

1. Put any rule or query still in the action into its service in `packages/core`.
2. Write the route in `modules/<area>/` (a new area also goes in `modules/index.ts`): an access decorator, `@Ctx()` for the clinic and branches, `ZodPipe` for
   the body, `@Id()` for ids in the path, and `unwrap(...)` around the service's result.
   A row the member can't reach is `mustFind(await …InScope(…), "…")`, a 404. Where several
   roles may, each by its own rule (a visit's record: its doctor, or `medical_records`), the
   rule is an `authorize…(ctx, id)` in core and the route calls `allowed(await authorize…)`.
3. Replace the action's body with a call through `api` (`apps/web/lib/api.ts`), and answer
   with `done(res, ...pages)`. Keep its name
   and answer, so the components don't change. Build paths with `route` whenever a value
   comes from the browser.
4. Test the route: who is refused, another clinic's rows, a branch-limited member, bad input.
5. A route the **browser** calls itself (an image, a download) also needs a line in the
   rewrites of `apps/web/next.config.ts` and in `API_ROUTES` of `apps/web/middleware.ts`.
   A private file is `redirectToMedia(res, path)`.

What a clinic does for itself and the platform console does for any clinic is written once, as
an abstract class of routes (`whatsapp/number-routes.ts`, `ai-agent/ai-setting-routes.ts`) that
each side extends with its own path and access rule. Its handlers take the clinic from
`@Target()`: the caller's own, or the `:clinicId` in a platform admin's path. Every console
route uses it, so a clinic that doesn't exist is a 404.

A route open to everyone (`@Public`) takes the clinic from the address: `hostClinic(req)`, 404
without one. What it may show is picked field by field in the service (`publicSite.ts`).

Files on a visit or an operation: `startUpload` gives the browser a slot, and `finishUpload`
checks what landed before a row is made (`packages/core/src/server/services/attachments.ts`).

## Answers

- Success: the data as JSON, or an empty body.
- Failure: `{ "error": "…" }`, in Arabic and fit to show. 400 bad input, 401 not signed in,
  403 not allowed, 404 no such row, 422 refused by a rule.
  A route can add `details` (the id of the patient who already has that number); the web
  gets them as `res.details`.
- Where a screen treats "no such thing" differently from a failure (a WhatsApp number removed
  in another tab closes its card), the route answers 404 for it and the action goes by
  `res.status`. A service says so by returning `missing("…")`, which `unwrap` turns into a 404.
- Lists take `?page=` and their filters: build the path with `withQuery`. An action behind an
  endless list returns `dataOrThrow(res)`, because the list shows "try again" on an error.
- Dates arrive in the web app as ISO text, not `Date`. Have the service return
  `toISOString()` and type them as `string`, so a page and an action give the same thing.
- A call that waits on something slow (sending a file over WhatsApp) passes `timeoutMs`; the
  default is a minute.

The web server needs `API_URL` when it **runs**, not only when it is built. If the API is
down, actions answer "تعذّر الاتصال بالخادم" instead of failing the page.
