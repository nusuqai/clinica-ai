// Runs the core and API tests against the throwaway Postgres and Redis on ports 55432
// and 56379 (`npm run test:db:up` first). Sets their addresses itself, so whichever .env you
// work with, tests can't reach a real one, nor OpenAI, WhatsApp or the file storage.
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
  REDIS_URL: "redis://localhost:56379",
  // Tests of the jobs turn them on, each with a REDIS_PREFIX of its own.
  JOBS_ENABLED: "false",
  DEBOUNCE_RETRY_SECONDS: "1",
  // Port 9 answers nothing; tests that need these services stand in for them.
  OPENAI_API_KEY: "test",
  EVOLUTION_API_URL: "http://127.0.0.1:9",
  EVOLUTION_API_KEY: "test",
  S3_ENDPOINT: "http://127.0.0.1:9",
  S3_ACCESS_KEY_ID: "test",
  S3_SECRET_ACCESS_KEY: "test",
  CLINIC_ASSETS_PUBLIC_URL: "http://127.0.0.1:9/clinic-assets",
  WHATSAPP_TOKEN_ENC_KEY: Buffer.alloc(32, 1).toString("base64"),
};

// On Windows, npm and npx are scripts that only a shell can start.
const shell = process.platform === "win32";
const run = (command, args) =>
  new Promise((resolve) => {
    spawn(command, args, { env, stdio: "inherit", shell }).on("exit", (code) => resolve(code ?? 1));
  });

// `db push`, not migrations: the history references Supabase's auth schema and
// can't replay on plain Postgres until the baseline migration (phase 7). The client is
// generated again because it goes stale when you switch branches.
if (await run("npx", ["prisma", "db", "push"])) process.exit(1);
if (await run("npx", ["prisma", "generate"])) process.exit(1);
// Triggers aren't part of schema.prisma, so `db push` doesn't create them.
const triggers = "packages/db/prisma/migrations/20261222000001_realtime_notify/migration.sql";
if (await run("npx", ["prisma", "db", "execute", "--file", triggers])) {
  process.exit(1);
}
if (await run("npx", ["tsc", "-b", "apps/api"])) process.exit(1);

const codes = await Promise.all(
  ["@clinica/core", "@clinica/api"].map((w) => run("npm", ["run", "test:run", "-w", w]))
);
process.exit(codes.some(Boolean) ? 1 : 0);
