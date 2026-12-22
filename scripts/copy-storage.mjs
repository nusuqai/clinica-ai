/**
 * Copies both file buckets from one S3-compatible storage to another, keeping
 * every path, then points the saved clinic logos at the new public address.
 *
 *   npm run storage:copy:dev               # dry run: only reports
 *   npm run storage:copy:dev -- --apply    # copies files
 *   npm run storage:copy:dev -- --logos            # dry run of the logo addresses
 *   npm run storage:copy:dev -- --logos --apply    # rewrites Clinic.logoUrl
 *
 * Safe to run again: files already there with the same size are skipped, and
 * nothing is ever deleted. Copies TO the app's own S3_* / CLINIC_ASSETS_PUBLIC_URL
 * settings FROM the same names prefixed with SOURCE_. Swap them to go back.
 */
import { createRequire } from "node:module";
import { S3 } from "@clinica/core/lib/s3";

const APPLY = process.argv.includes("--apply");
const LOGOS = process.argv.includes("--logos");
const PARALLEL = 4;

const unknown = process.argv.slice(2).filter((a) => !["--apply", "--logos"].includes(a));
if (unknown.length) fail(`unknown option: ${unknown.join(" ")}`);

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function env(name) {
  return process.env[name] || fail(`${name} is not set.`);
}

const storage = (prefix) => ({
  endpoint: env(`${prefix}S3_ENDPOINT`),
  region: process.env[`${prefix}S3_REGION`] || "auto",
  accessKeyId: env(`${prefix}S3_ACCESS_KEY_ID`),
  secretAccessKey: env(`${prefix}S3_SECRET_ACCESS_KEY`),
});

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

async function copyBucket(source, target, bucket) {
  const [from, to] = await Promise.all([source.list(bucket), target.list(bucket)]);
  // Supabase's marker for empty folders, not a file.
  const files = [...from].filter(([key]) => !key.endsWith(".emptyFolderPlaceholder"));
  const missing = files.filter(([key, size]) => to.get(key) !== size);
  const bytes = missing.reduce((sum, [, size]) => sum + size, 0);
  console.log(`${bucket}: ${files.length} files, ${missing.length} to copy (${mb(bytes)})`);
  if (!APPLY) return 0;

  let failed = 0;
  const queue = missing.values();
  const worker = async () => {
    for (const [key] of queue) {
      try {
        const object = await source.get(bucket, key);
        if (!object) continue; // Deleted since the listing.
        await target.put(bucket, key, object.bytes, object.contentType);
        const copy = await target.head(bucket, key);
        if (copy?.size !== object.size) throw new Error("size differs after copying");
      } catch (err) {
        failed++;
        console.error(`✗ ${bucket}/${key}: ${err instanceof Error ? err.message : err}`);
      }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  console.log(`${bucket}: copied ${missing.length - failed}, failed ${failed}`);
  return failed;
}

async function rewriteLogos(target, bucket) {
  const base = (name) => `${env(name).replace(/\/+$/, "")}/`;
  const from = base("SOURCE_CLINIC_ASSETS_PUBLIC_URL");
  const to = base("CLINIC_ASSETS_PUBLIC_URL");
  if (from === to) fail("the old and new public addresses are the same.");

  const { PrismaClient } = createRequire(import.meta.url)("@prisma/client");
  const prisma = new PrismaClient();
  let failed = 0;
  try {
    const clinics = await prisma.clinic.findMany({
      where: { logoUrl: { startsWith: from } },
      select: { id: true, logoUrl: true },
    });
    console.log(`${clinics.length} clinic logos to repoint`);
    for (const { id, logoUrl } of clinics) {
      const key = decodeURIComponent(logoUrl.slice(from.length).split(/[?#]/)[0]);
      if (!(await target.head(bucket, key))) {
        failed++;
        console.error(`✗ clinic ${id}: ${key} is not in the new storage, left as it was`);
        continue;
      }
      if (!APPLY) continue;
      // Only if nobody changed the logo meanwhile.
      await prisma.clinic.updateMany({
        where: { id, logoUrl },
        data: { logoUrl: to + logoUrl.slice(from.length) },
      });
    }
  } finally {
    await prisma.$disconnect();
  }
  return failed;
}

const target = new S3(storage(""));
const assets = process.env.CLINIC_ASSETS_BUCKET || "clinic-assets";
let failed = 0;
if (LOGOS) {
  failed = await rewriteLogos(target, assets);
} else {
  const source = new S3(storage("SOURCE_"));
  if (env("SOURCE_S3_ENDPOINT") === env("S3_ENDPOINT")) fail("source and target are the same.");
  for (const bucket of [process.env.PATIENT_MEDIA_BUCKET || "patient-media", assets]) {
    failed += await copyBucket(source, target, bucket);
  }
}
if (!APPLY) console.log("Dry run: nothing was changed. Add --apply to do it.");
process.exit(failed ? 1 : 0);
