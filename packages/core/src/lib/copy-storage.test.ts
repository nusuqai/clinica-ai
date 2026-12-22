import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import path from "node:path";
import { after, before, test } from "node:test";
import { assertTestDatabase, closeDb, makeClinic } from "../testing/db";
import { startFakeS3 } from "../testing/s3";
import { prisma } from "./prisma";

const root = path.join(__dirname, "../../../..");
const OLD = "https://old.example.com/public/clinic-assets";
const NEW = "https://assets.example.com";

let source: Awaited<ReturnType<typeof startFakeS3>>;
let target: Awaited<ReturnType<typeof startFakeS3>>;
before(async () => {
  assertTestDatabase();
  [source, target] = await Promise.all([startFakeS3(), startFakeS3()]);
});
after(async () => {
  await Promise.all([source.close(), target.close(), closeDb()]);
});

const run = (...args: string[]) =>
  new Promise<{ code: number; output: string }>((resolve) => {
    const env = {
      ...process.env,
      ...source.env("SOURCE_"),
      ...target.env(),
      SOURCE_CLINIC_ASSETS_PUBLIC_URL: OLD,
      CLINIC_ASSETS_PUBLIC_URL: NEW,
    };
    execFile("node", ["scripts/copy-storage.mjs", ...args], { cwd: root, env }, (err, out, log) =>
      resolve({ code: err ? 1 : 0, output: out + log })
    );
  });

const file = (text: string, contentType: string) => ({ bytes: Buffer.from(text), contentType });

test("copies both buckets under the same paths, then repoints the logos", async () => {
  for (let i = 0; i < 5; i++) {
    source.objects.set(`patient-media/c1/v1/${i}.ogg`, file(`voice ${i}`, "audio/ogg"));
  }
  source.objects.set("clinic-assets/logos/c1/a.png", file("logo", "image/png"));
  // A half-copied file from an interrupted run, and one only the target has.
  target.objects.set("patient-media/c1/v1/0.ogg", file("voi", "audio/ogg"));
  target.objects.set("patient-media/c1/v1/new.ogg", file("new", "audio/ogg"));

  const dry = await run();
  assert.equal(dry.code, 0, dry.output);
  assert.equal(target.objects.size, 2);

  const applied = await run("--apply");
  assert.equal(applied.code, 0, applied.output);
  for (const [key, object] of source.objects) assert.deepEqual(target.objects.get(key), object);
  assert.ok(target.objects.has("patient-media/c1/v1/new.ogg"));
  assert.match((await run("--apply")).output, /5 files, 0 to copy/);

  const logos = {
    copied: `${OLD}/logos/c1/a.png`,
    missing: `${OLD}/logos/c1/gone.png`,
    external: "https://elsewhere.example.com/logo.png",
  };
  const ids: Record<string, string> = {};
  for (const [name, logoUrl] of Object.entries(logos)) {
    const { id } = await makeClinic();
    await prisma.clinic.update({ where: { id }, data: { logoUrl } });
    ids[name] = id;
  }
  const logoOf = async (name: string) =>
    (await prisma.clinic.findUniqueOrThrow({ where: { id: ids[name] } })).logoUrl;

  await run("--logos");
  assert.equal(await logoOf("copied"), logos.copied);
  const rewrite = await run("--logos", "--apply");
  assert.equal(rewrite.code, 1, "a logo that wasn't copied is reported");
  assert.equal(await logoOf("copied"), `${NEW}/logos/c1/a.png`);
  assert.equal(await logoOf("missing"), logos.missing);
  assert.equal(await logoOf("external"), logos.external);
});
