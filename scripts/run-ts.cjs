/**
 * Runs a TypeScript script that imports app code (`@/…`, "server-only"
 * modules) outside Next.js, e.g. a local seed:
 *
 *   npx dotenv -e .env.local -- node scripts/run-ts.cjs scripts/seed-demo-medical-center.ts
 */
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const run = require("jiti")(__filename, {
  // "server-only" throws outside a React server bundle: load a stub instead.
  alias: { "@": root, "server-only": path.join(__dirname, "server-only-stub.cjs") },
  esmResolve: true,
});
run(path.resolve(process.argv[2]));
