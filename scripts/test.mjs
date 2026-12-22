// Runs the core and API tests against the throwaway Postgres on port 55432
// (`npm run test:db:up` first). Sets its own DATABASE_URL, so whichever .env you
// work with, tests can't reach a real database.
import { spawn } from "node:child_process";

const DATABASE_URL = "postgresql://clinica:clinica@localhost:55432/clinica_test";
const env = {
  ...process.env,
  NODE_ENV: "test",
  TZ: "UTC",
  DATABASE_URL,
  DIRECT_URL: DATABASE_URL,
  NEXT_PUBLIC_ROOT_DOMAIN: "localhost:3000",
  APP_URL: "http://localhost:3000",
};

const run = (command, args) =>
  new Promise((resolve) => {
    spawn(command, args, { env, stdio: "inherit" }).on("exit", (code) => resolve(code ?? 1));
  });

// `db push`, not migrations: the history references Supabase's auth schema and
// can't replay on plain Postgres until the baseline migration (phase 7). It also
// regenerates the Prisma client, which goes stale when you switch branches.
if (await run("npx", ["prisma", "db", "push"])) process.exit(1);
// Triggers aren't part of schema.prisma, so `db push` doesn't create them.
const triggers = "packages/db/prisma/migrations/20261222000001_realtime_notify/migration.sql";
if (await run("npx", ["prisma", "db", "execute", "--url", DATABASE_URL, "--file", triggers])) {
  process.exit(1);
}
if (await run("npx", ["tsc", "-b", "apps/api"])) process.exit(1);

const codes = await Promise.all(
  ["@clinica/core", "@clinica/api"].map((w) => run("npm", ["run", "test:run", "-w", w]))
);
process.exit(codes.some(Boolean) ? 1 : 0);
