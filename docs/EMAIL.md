# Email delivery (Resend)

All transactional + auth emails (clinic-request acknowledgement, approval invite,
rejection, admin-created invite, password reset, email change) are sent through
**[Resend](https://resend.com)**. The links and codes in them are our own
([auth.md](auth.md)).

## How it works

```
action (e.g. approveClinicRequest)
  └─ lib/email/send-auth-email.ts
       └─ createAuthLink() (lib/auth/links.ts) → https://<clinic>/set-password?token=…
       └─ render template (lib/email/templates) → sendEmail() (lib/email/resend.ts)
                                                     └─ Resend API
```

The link opens a page that asks the person to act: `/set-password`,
`/reset-password` or `/confirm-email`. Opening it changes nothing by itself.

Transactional emails with no token (request received / rejected) go
straight through `lib/email/send-transactional.ts`.

Sending **never throws** — if `RESEND_API_KEY` is unset it's a logged no-op, and
delivery failures are swallowed so approving a clinic (etc.) still succeeds.

## One-time setup

### 1. Resend account + domain

1. Create a free account at [resend.com](https://resend.com) (3k emails/mo).
2. **Domains → Add Domain** → enter your sending domain (a subdomain such as
   `mail.yourdomain.com` is recommended).
3. Resend shows **SPF / DKIM / DMARC** records.

### 2. Namecheap DNS

Domain List → **Manage** → **Advanced DNS** → add each record from Resend
(matching Host + Value exactly). Then click **Verify** in Resend.

### 3. Environment

Add to `.env.local` / `.env.dev` / `.env.prod`:

```
RESEND_API_KEY=re_xxxxxxxx
EMAIL_FROM="Nusuq <noreply@yourdomain.com>"
```

The API needs these too: it sends the sign-up codes and password links, and won't
start in production without `RESEND_API_KEY`.

`APP_URL` (already present) must point at the deployed origin in production so
the links in emails resolve correctly.

## Testing before the domain verifies

Leave `EMAIL_FROM` blank to use Resend's sandbox sender `onboarding@resend.dev`.
It only delivers to **your own Resend account email**, but it's enough to confirm
the wiring end-to-end (approve a request whose email is your Resend login).

## Templates

`lib/email/templates/` — a shared branded `layout.ts` plus one builder per flow
in `index.ts`. All are Arabic RTL and embed the clinic name in the body (sender
is the platform brand, Nusuq). To add a flow: add a builder, then a sender in
`send-auth-email.ts` (token flows) or `send-transactional.ts` (no token).

## Sign-up codes

Sign-up exists only at a clinic (`/register` on its own address) and is confirmed with
an emailed code: see [auth.md](auth.md). Without `RESEND_API_KEY` the code is printed in
the API's log, so you can still test. Signing in before entering the code sends a new
one and continues the sign-up.
