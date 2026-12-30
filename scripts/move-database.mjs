/**
 * Moves the data of a Supabase database into the new one, which `init` created empty.
 *
 *   npm run db:move                      # rehearse: converts and checks, loads nothing
 *   npm run db:move -- --apply           # loads it
 *
 * From SOURCE_DATABASE_URL (a session connection, port 5432) to DIRECT_URL. Needs Docker.
 * The source is only read. The work happens on a temporary copy, deleted at the end:
 * migrations-supabase/ convert it there, then the target gets everything in one
 * transaction, or nothing. Every row is compared afterwards.
 *
 *   --leave-extra   go on although the source has tables or columns the target lacks;
 *                   they stay behind, and are listed
 *   --replace       empty the target first (only a database on this computer)
 *
 * On the day: stop the old site first, or what is written meanwhile is lost. Files move
 * with `npm run storage:copy`.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const OPTIONS = ["--apply", "--leave-extra", "--replace"];
const has = (option) => process.argv.includes(option);
const CONTAINER = `clinica-move-${process.pid}`;
const LOCAL = ["localhost", "127.0.0.1"];

class Refused extends Error {}
const fail = (message) => {
  throw new Refused(message);
};

/** An address as seen from inside the container, without what only Prisma understands. */
function forContainer(name) {
  if (!process.env[name]) fail(`${name} is not set.`);
  const url = new URL(process.env[name]);
  if (LOCAL.includes(url.hostname)) url.hostname = "host.docker.internal";
  for (const key of [...url.searchParams.keys()]) {
    if (key !== "sslmode") url.searchParams.delete(key);
  }
  return url.toString();
}

function run(command, args, { input, env, quiet } = {}) {
  const result = spawnSync(command, args, {
    input,
    env: { ...process.env, ...env },
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (quiet) return null;
    throw new Error(`${result.stderr || result.stdout}`.trim().slice(-3000));
  }
  return result.stdout;
}

let env;
/** Runs a shell script in the container. $SOURCE, $TARGET and $COPY are the databases. */
const inContainer = (script, input) =>
  run(
    "docker",
    ["exec", "-i", "-e", "SOURCE", "-e", "TARGET", "-e", "COPY", CONTAINER, "bash", "-c"].concat(
      `set -euo pipefail; ${script}`
    ),
    { input, env }
  );
const sql = (db, query) =>
  inContainer(`psql "$${db}" -XqtA -v ON_ERROR_STOP=1 -f -`, query).split("\n").filter(Boolean);

const TABLES = `SELECT c.oid, c.relname FROM pg_class c
  WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r'
    AND c.relname <> '_prisma_migrations'`;
const tables = (db) => sql(db, `SELECT relname FROM (${TABLES}) t ORDER BY 1`);
const columns = (db) =>
  sql(
    db,
    `SELECT t.relname || '.' || a.attname FROM (${TABLES}) t
     JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum > 0 AND NOT a.attisdropped ORDER BY 1`
  );
const id = (name) => `"${name.replaceAll('"', '""')}"`;

/** Table → "rows|fingerprint of all rows", whatever the order of rows and columns. */
function contents(db, names) {
  const query = names
    .map(
      (t) => `SELECT '${t}|' || count(*) || '|' ||
        coalesce(sum(hashtextextended(to_jsonb(t)::text, 0)::numeric), 0) FROM public.${id(t)} t`
    )
    .join(" UNION ALL ");
  return new Map(
    sql(db, `SET timezone = 'UTC'; ${query}`).map((line) => {
      const [table, rows, print] = line.split("|");
      return [table, { rows: Number(rows), print }];
    })
  );
}

function main() {
  const unknown = process.argv.slice(2).filter((a) => !OPTIONS.includes(a));
  if (unknown.length) fail(`unknown option: ${unknown.join(" ")}`);
  const password = randomBytes(16).toString("hex");
  env = {
    SOURCE: forContainer("SOURCE_DATABASE_URL"),
    TARGET: forContainer("DIRECT_URL"),
    COPY: `postgresql://postgres:${password}@127.0.0.1:5432/postgres`,
    POSTGRES_PASSWORD: password,
  };
  const [source, target] = [process.env.SOURCE_DATABASE_URL, process.env.DIRECT_URL].map(
    (address) => new URL(address)
  );
  const place = (url) => `${url.hostname}:${url.port || 5432}${url.pathname}`;
  if (place(source) === place(target)) fail("the source and the target are the same database.");
  if (has("--replace") && !LOCAL.includes(target.hostname)) {
    fail("--replace only works on a database on this computer.");
  }
  console.log(`From ${place(source)} to ${place(target)}`);

  run(
    "docker",
    ["run", "-d", "--rm", "--name", CONTAINER, "-e", "POSTGRES_PASSWORD"].concat([
      "--add-host=host.docker.internal:host-gateway",
      "-p",
      "127.0.0.1::5432",
      "postgres:17",
    ]),
    { env }
  );
  inContainer(`for i in $(seq 60); do pg_isready -qh 127.0.0.1 && exit 0; sleep 1; done; exit 1`);

  const wanted = tables("TARGET");
  if (!wanted.includes("users")) fail("the target has no tables yet: run prisma:deploy on it.");
  const filled = [...contents("TARGET", wanted)].filter(([, { rows }]) => rows);
  if (filled.length && !has("--replace")) {
    fail(`the target already has data, in ${filled.length} tables.`);
  }

  console.log("Copying the source…");
  // Of Supabase's own tables, only the accounts' rows are needed.
  sql("COPY", "CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role");
  inContainer(`
    skip=$(psql "$SOURCE" -XqtA -v ON_ERROR_STOP=1 -c "SELECT '--exclude-table-data=auth.' || relname
      FROM pg_class WHERE relnamespace = 'auth'::regnamespace AND relkind IN ('r', 'p')
      AND relname <> 'users'")
    pg_dump "$SOURCE" -Fc --no-owner --no-acl -n public -n auth $skip -f /tmp/source.dump
    psql "$COPY" -Xqc 'DROP SCHEMA public'
    pg_restore -d "$COPY" --no-owner --no-acl --exit-on-error /tmp/source.dump`);
  const before = contents("COPY", tables("COPY"));

  // Before converting: that step refuses tables it doesn't know.
  const known = new Set([...wanted, "otp_requests"]);
  const extraTables = [...before.keys()].filter((t) => !known.has(t));
  const wantedColumns = new Set(columns("TARGET"));
  const extraColumns = columns("COPY").filter((c) => {
    const table = c.split(".")[0];
    return wanted.includes(table) && !wantedColumns.has(c);
  });
  if (extraTables.length || extraColumns.length) {
    console.log("Only in the source, so they would be left behind:");
    for (const t of extraTables) console.log(`  table ${t} (${before.get(t).rows} rows)`);
    for (const c of extraColumns) {
      const [t, column] = c.split(".");
      const [used] = sql("COPY", `SELECT count(${id(column)}) FROM public.${id(t)}`);
      console.log(`  column ${c} (filled in ${used} rows)`);
    }
    if (!has("--leave-extra")) fail("add --leave-extra if that is right.");
    sql(
      "COPY",
      [
        ...extraTables.map((t) => `DROP TABLE public.${id(t)} CASCADE;`),
        ...extraColumns.map((c) => {
          const [t, column] = c.split(".");
          return `ALTER TABLE public.${id(t)} DROP COLUMN ${id(column)} CASCADE;`;
        }),
      ].join("\n")
    );
  }

  console.log("Converting the copy…");
  const port = run("docker", ["port", CONTAINER, "5432"]).trim().split("\n")[0].split(":").pop();
  run(
    process.execPath,
    ["node_modules/prisma/build/index.js", "migrate", "deploy", "--config"].concat(
      "packages/db/prisma/migrations-supabase/prisma.config.ts"
    ),
    { env: { MOVE_COPY_URL: `postgresql://postgres:${password}@127.0.0.1:${port}/postgres` } }
  );
  const [have, need] = [columns("COPY"), columns("TARGET")];
  const differ = [
    ...have.filter((c) => !need.includes(c)).map((c) => `${c} (only in the source)`),
    ...need.filter((c) => !have.includes(c)).map((c) => `${c} (only in the target)`),
  ];
  if (differ.length) fail(`the converted copy doesn't fit:\n  ${differ.join("\n  ")}`);

  const converted = contents("COPY", wanted);
  const total = [...converted.values()].reduce((sum, { rows }) => sum + rows, 0);
  console.log(`Converted: ${total} rows in ${wanted.length} tables. Changed by it:`);
  for (const t of new Set([...before.keys(), ...wanted])) {
    if (extraTables.includes(t)) continue;
    const [was, is] = [before.get(t)?.rows ?? 0, converted.get(t)?.rows ?? 0];
    if (was !== is) console.log(`  ${t}: ${was} → ${is}`);
  }
  if (!has("--apply")) {
    return console.log("Rehearsal: nothing was loaded. Add --apply to do it.");
  }

  console.log("Loading…");
  // Tables refer to each other in circles, so no order of loading satisfies the foreign
  // keys. They come back at the end, which checks every one of them.
  const keys = `FROM pg_constraint WHERE contype = 'f' AND connamespace = 'public'::regnamespace`;
  const lines = (query) => sql("TARGET", `SET search_path = ''; ${query}`).join("\n");
  const pre = [
    has("--replace") ? `TRUNCATE ${wanted.map((t) => `public.${id(t)}`).join(", ")};` : "",
    lines(
      `SELECT format('ALTER TABLE %s DROP CONSTRAINT %I;', conrelid::regclass, conname) ${keys}`
    ),
    ...wanted.map((t) => `ALTER TABLE public.${id(t)} DISABLE TRIGGER USER;`),
  ].join("\n");
  const post = [
    lines(`SELECT format('ALTER TABLE %s ADD CONSTRAINT %I %s;', conrelid::regclass, conname,
      pg_get_constraintdef(oid)) ${keys}`),
    ...wanted.map((t) => `ALTER TABLE public.${id(t)} ENABLE TRIGGER USER;`),
  ].join("\n");
  inContainer("cat > /tmp/pre.sql", pre);
  inContainer("cat > /tmp/post.sql", post);
  inContainer(`
    pg_dump "$COPY" --data-only --no-owner --no-acl -n public -T public._prisma_migrations \
      -f /tmp/data.sql
    psql "$TARGET" -Xq -v ON_ERROR_STOP=1 --single-transaction \
      -f /tmp/pre.sql -f /tmp/data.sql -f /tmp/post.sql -c 'SELECT 1' > /dev/null
    psql "$TARGET" -Xqc 'ANALYZE'`);

  const loaded = contents("TARGET", wanted);
  const wrong = wanted.filter((t) => loaded.get(t).print !== converted.get(t).print);
  if (wrong.length) fail(`loaded, but these tables differ from the copy: ${wrong.join(", ")}`);
  console.log(`✔ ${total} rows loaded, and every table is identical to the converted copy.`);
}

const started = Date.now();
const cleanUp = () => run("docker", ["rm", "-fv", CONTAINER], { quiet: true });
process.on("SIGINT", () => {
  cleanUp();
  process.exit(130);
});
try {
  main();
  console.log(`Took ${Math.round((Date.now() - started) / 1000)}s.`);
} catch (err) {
  console.error(`✗ ${err instanceof Refused ? err.message : (err.stack ?? err)}`);
  process.exitCode = 1;
} finally {
  cleanUp();
}
