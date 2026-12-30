# Migrations

| Folder                 | For                                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `migrations/`          | Plain Postgres: `20261230000001_init` builds the whole database, later ones follow it                                 |
| `migrations-supabase/` | The 61 migrations from the Supabase time. Kept to convert a copy of the live data when it moves; delete after go-live |

**Never run `prisma:deploy` or `prisma:migrate` against a Supabase database** (local or
hosted). It already has these tables, so `init` fails there and is recorded as failed.
Check where `DATABASE_URL` and `DIRECT_URL` point first.

## Changing the schema

1. `npm run db:up` (Postgres on port 5434), with `.env.local` pointing at it.
2. Edit `schema.prisma`.
3. `npm run prisma:migrate -- --name what_changed` writes the migration, applies it, and
   checks that the whole history still builds an empty database.
4. `npm run prisma:generate`, then `npm test`: tests run on the real migrations.
5. Commit the new folder. Servers apply it with `prisma migrate deploy`.

Don't edit a migration that has been applied anywhere; add another.

## What Prisma doesn't know about

The end of `init` has what `schema.prisma` can't describe: a `CHECK` on health answers, two
partial unique indexes on `whatsapp_configs`, and the triggers behind the live inbox. Read
each generated migration before applying it, and add such things to it by hand
(`npm run prisma:migrate -- --create-only`).
