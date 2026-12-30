# Accounts and signing in

## One account per clinic

An account (`users` row) belongs to one clinic. The same person at two clinics has two
accounts, each with its own password, profile, phone and records, and neither clinic can
tell the other one exists. This holds for patients, staff, doctors and clinic admins.

- Email and phone are unique **within a clinic**, so every lookup by either names the clinic
  (`packages/core/src/server/services/accounts.ts`).
- Platform admins belong to no clinic (`clinicId` is null). They can enter every clinic.
- Sign-in on the main site is for platform admins only. Everyone else signs in at their
  clinic's own address.
- Someone taken off a clinic's team keeps their account. If they sign in again, they are a
  patient there.

## How it works

The browser calls `/api/auth/*`; Next.js forwards it to the API
(`apps/api/src/modules/auth/auth.controller.ts`), and the rules are in
`packages/core/src/server/services/auth.ts`.

| What            | How                                                                                                       |
| --------------- | --------------------------------------------------------------------------------------------------------- |
| Session         | Random token in the `clinica_session` cookie; only its hash is stored. Ends after 30 days without a visit |
| Where it works  | Only on the clinic's own address. A platform admin signs in on each address separately                    |
| Password        | bcrypt, the format Supabase used, so old passwords still work                                             |
| Sign-up         | Kept in `pending_signups` until the emailed code is entered in the same browser. No account before that   |
| Code            | 6 digits, one hour, five tries, one email a minute                                                        |
| Emailed links   | One use, 24 hours. Opening one changes nothing until the person presses the button                        |
| New password    | Signs the account out everywhere                                                                          |
| Forgot password | Always gives the same answer, so it can't be used to find out who has an account                          |

Limits on repeated attempts are counted in the database (`auth_throttles`):

| Action         | Limit                                                                            |
| -------------- | -------------------------------------------------------------------------------- |
| Sign-in        | Per 15 minutes: 10 per account from one address, 50 per account, 200 per address |
| Sign-up        | 30 an hour per address                                                           |
| Password reset | 30 an hour per address, one a minute per email                                   |

The address comes from the first entry of `x-forwarded-for`, so the proxy in front of the
site must set that header itself and not pass on what the visitor sent. Vercel and Caddy do.
The API must not be reachable from the internet except through it.

The web proxy (`apps/web/proxy.ts`) only checks that a session cookie exists. **Every page, server action and
route must check access itself** with the helpers in `apps/web/lib/auth.ts`, or an access
decorator in the API. A check in a layout does not protect the pages under it.

## Moving from Supabase Auth

The migration `20261223000001_accounts_per_clinic` copies the accounts and splits people who
are at several clinics. They keep their account at the clinic they joined first and get a new
one, with the same password, at each other clinic. That clinic's records move to it.

It has to go live together with the new version: the old version can't sign anyone in after it.

1. See who is affected. This only reads:

   ```bash
   npm run accounts:report:prod              # add "-- --names" for names and emails
   ```

2. Try the migration on a restored copy of the database.
3. Take a backup. There is no automatic way back.
4. Host the API, and set `API_URL` for the web app.
5. Stop the site, run `npm run prisma:deploy:prod`, deploy both apps, start the site.

What people will notice:

- Everyone signs in once more, with the same password.
- Clinic staff who used the main site must use their clinic's address.
- Links and codes emailed before the change stop working. They can ask for new ones.
- Someone who never confirmed their email has to sign up again. Their phone number is still
  on the old record, so the clinic may need to help.

## Adding a platform admin

There is no screen for this. Insert the account, then use "forgot password" on the main site
to set its password:

```sql
WITH u AS (
  INSERT INTO users (id, email, "emailConfirmedAt", "updatedAt")
  VALUES (gen_random_uuid(), 'name@example.com', now(), now()) RETURNING id
)
INSERT INTO profiles (id, "fullName", "isPlatformAdmin", "updatedAt")
SELECT id, 'Name', true, now() FROM u;
```
