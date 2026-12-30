// Part of `npm run storage:up`: waits for the local file storage, then creates its two
// buckets. Only ever this computer's: the address and keys are those of docker/storage.
import { presignUrl } from "@clinica/core/lib/s3";

const config = { region: "us-east-1", accessKeyId: "clinica", secretAccessKey: "clinica-local" };

async function create(bucket) {
  const url = `http://localhost:9000/${bucket}`;
  let problem;
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const signed = presignUrl(config, { method: "PUT", url, expiresIn: 60 });
      const res = await fetch(signed, { method: "PUT" });
      // 409: it is already there.
      if (res.ok || res.status === 409) return console.log(`✔ ${bucket}`);
      problem = `${res.status} ${await res.text()}`;
    } catch (err) {
      problem = err.cause?.message ?? err.message;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`could not create ${bucket}: ${problem}`);
}

for (const bucket of ["patient-media", "clinic-assets"]) await create(bucket);
