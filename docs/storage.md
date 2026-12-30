# File storage

Files live in two buckets on any S3-compatible provider (Cloudflare R2, AWS S3, or
Supabase Storage through its S3 endpoint). The provider is only a setting: see "File
storage" in `.env.example`.

| Bucket          | Access  | Holds                                                     |
| --------------- | ------- | --------------------------------------------------------- |
| `patient-media` | private | Chat media, voice notes, visit and operation files        |
| `clinic-assets` | public  | Clinic logos, saved as full addresses in `Clinic.logoUrl` |

- Code: `packages/core/src/lib/storage.ts` (what we store and where), on top of
  `packages/core/src/lib/s3.ts` (the S3 protocol).
- **Browser uploads:** a server action returns a signed address valid for 10 minutes,
  for one path, one type and one size. The browser sends the file there with
  `uploadToTarget`. The server then checks the stored file before recording it.
- **Reading:** the media routes check who is asking, then redirect to an address
  valid for 10 minutes.

## On your computer

`npm run storage:up` runs a small S3 server in Docker (SeaweedFS) and creates both buckets.
Then, in `.env.local`:

```bash
S3_ENDPOINT=http://localhost:9000
S3_REGION=us-east-1
S3_ACCESS_KEY_ID=clinica
S3_SECRET_ACCESS_KEY=clinica-local
CLINIC_ASSETS_PUBLIC_URL=http://localhost:9000/clinic-assets
```

## Setting up a provider

1. Create both buckets. Keep `patient-media` private. For R2, the data location is
   fixed when the bucket is created, so check the rules for patient data first.
2. Create an access key limited to these two buckets, with read and write.
3. Give `clinic-assets` a public address (on R2, a custom domain; `r2.dev` is
   rate-limited and meant for development) and put it in `CLINIC_ASSETS_PUBLIC_URL`.
4. Allow browsers to reach the buckets. Without this CORS rule on **both** buckets,
   uploads fail:

   ```json
   [
     {
       "AllowedOrigins": ["https://*.clinica-ai.nusuqai.com", "https://clinica-ai.nusuqai.com"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["Content-Type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

   Add `http://localhost:3000` and `http://*.localhost:3000` on development buckets.
   GET is there because the platform console reads a logo's colours in the browser,
   and the inbox copies a quick reply's image.

## Moving from Supabase Storage

Paths don't change, so nothing in the database moves except `Clinic.logoUrl`.

1. **Deploy the code still pointing at Supabase.** Turn on the S3 connection in
   Supabase's storage settings, create an access key there, and set `S3_*` to it.
   `CLINIC_ASSETS_PUBLIC_URL` is
   `https://<ref>.supabase.co/storage/v1/object/public/clinic-assets`.
   This key can read every file: keep it on the server.
2. Set up the new provider (above). In the `.env` file, move the Supabase values to
   the same names with `SOURCE_` in front (`SOURCE_S3_ENDPOINT`, `SOURCE_S3_REGION`,
   `SOURCE_S3_ACCESS_KEY_ID`, `SOURCE_S3_SECRET_ACCESS_KEY`,
   `SOURCE_CLINIC_ASSETS_PUBLIC_URL`) and put the new provider's in `S3_*`.
3. Copy: `npm run storage:copy:prod`, a dry run, then again with `-- --apply`.
4. Deploy with the new settings.
5. Copy once more with `-- --apply`, for files saved during the switch.
6. Repoint the logos: `npm run storage:copy:prod -- --logos`, then with `--apply`.
7. Keep the Supabase buckets until you're sure.

**Going back:** swap the `SOURCE_` values with the plain ones and repeat steps 3 to 6.
The script never deletes anything. A file deleted in the app between the two copies
comes back as an unreachable leftover.
