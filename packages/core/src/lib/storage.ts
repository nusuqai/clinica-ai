import "#server-only";
import { S3 } from "./s3";

/**
 * Patient-media storage (issue #49) — voice notes and any other binary a
 * patient sends. The bucket is PRIVATE and only the server holds its keys: bytes
 * are written by the server, or by a browser through a one-off signed URL, and
 * read back through short-lived signed URLs (never a public URL).
 *
 * Layout: `<clinicId>/<conversationId>/<uuid>.<ext>` — per-clinic prefix so a
 * clinic's media is isolated, grouped by conversation for easy inspection.
 *
 * The audio bytes live ONLY in the bucket. The database stores a pointer to
 * `path` plus the transcript (see `Message.metadata.voice`); it never holds the
 * audio itself.
 */

/** Private bucket for patient-sent media. Create it per environment (local
 *  stack, dev, prod) — buckets are not part of Prisma migrations. */
export const PATIENT_MEDIA_BUCKET = process.env.PATIENT_MEDIA_BUCKET ?? "patient-media";

/** Upper bound for one patient-media object. */
export const PATIENT_MEDIA_MAX_BYTES = 100 * 1024 * 1024; // 100 MB

/** How long a browser has to START an upload (seconds). */
const UPLOAD_URL_TTL = 60 * 10;

/** Default signed-URL lifetime (seconds) — short: URLs are minted on demand
 *  when someone opens the player, not stored. */
const DEFAULT_SIGNED_URL_TTL = 60 * 10; // 10 minutes

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set (file storage, see .env.example)`);
  return value;
}

let client: S3 | undefined;

function s3(): S3 {
  return (client ??= new S3({
    endpoint: requireEnv("S3_ENDPOINT"),
    region: process.env.S3_REGION || "auto",
    accessKeyId: requireEnv("S3_ACCESS_KEY_ID"),
    secretAccessKey: requireEnv("S3_SECRET_ACCESS_KEY"),
  }));
}

/** Strips any `; codecs=…` parameter — MediaRecorder emits
 *  `audio/webm;codecs=opus` and WhatsApp `audio/ogg; codecs=opus`, but
 *  players and our own lists key on the base type. */
function baseMime(mime: string): string {
  return mime.split(";")[0].trim().toLowerCase();
}

/** The types we store under their own name, with their file extension. */
const EXT_BY_MIME: Record<string, string> = {
  // Audio (voice notes).
  "audio/ogg": "ogg",
  "audio/opus": "ogg",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/wav": "wav",
  "audio/webm": "webm",
  "audio/amr": "amr",
  "audio/3gpp": "3gp",
  // Images.
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  // Video.
  "video/mp4": "mp4",
  "video/3gpp": "3gp",
  "video/quicktime": "mov",
  // Documents.
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "text/plain": "txt",
  "text/csv": "csv",
  "application/zip": "zip",
};

/** Maps a media mime type to a file extension for the stored object. */
function extForMime(mime: string): string {
  const base = baseMime(mime);
  return Object.hasOwn(EXT_BY_MIME, base) ? EXT_BY_MIME[base] : "bin";
}

/** The type an object is stored (and later served) as. Anything we don't know,
 *  such as an HTML page, becomes a plain download the browser won't open. */
function storedMime(mime: string): string {
  const base = baseMime(mime);
  return Object.hasOwn(EXT_BY_MIME, base) ? base : "application/octet-stream";
}

export interface UploadPatientMediaArgs {
  clinicId: string;
  conversationId: string;
  bytes: ArrayBuffer | Uint8Array | Buffer;
  contentType: string;
}

export interface StoredMedia {
  /** Object path within the bucket — persist this, not a URL. */
  path: string;
  contentType: string;
  /** Byte length of the stored object. */
  size: number;
}

/** Categorises a mime type into the media kind used for outbound sends + the
 *  stored metadata. Anything non-media is treated as a document. */
export function outboundMediaKind(mime: string): "image" | "video" | "audio" | "document" {
  const base = mime.split(";")[0].trim().toLowerCase();
  if (base.startsWith("image/")) return "image";
  if (base.startsWith("video/")) return "video";
  if (base.startsWith("audio/")) return "audio";
  return "document";
}

/** One browser upload: PUT the file to `url` with `contentType`, both exactly as
 *  given (`uploadToTarget` in the web app). */
export interface UploadTarget {
  /** Object path within the bucket — persist this once the upload lands. */
  path: string;
  url: string;
  contentType: string;
}

/**
 * Signs a one-off upload so a browser can send a file DIRECTLY to the bucket,
 * bypassing the server's request body limit. The type and exact size are part of
 * the signature. A provider may not enforce the size, so whoever records the
 * file must check it with `statPatientMedia`.
 */
function uploadTarget(args: {
  bucket: string;
  path: string;
  contentType: string;
  size: number;
  maxBytes: number;
}): UploadTarget {
  const { bucket, path, contentType, size, maxBytes } = args;
  if (!Number.isSafeInteger(size) || size <= 0 || size > maxBytes) {
    throw new Error(`invalid upload size: ${size}`);
  }
  const url = s3().presign("PUT", bucket, path, {
    expiresIn: UPLOAD_URL_TTL,
    headers: { "content-type": contentType, "content-length": String(size) },
  });
  return { path, url, contentType };
}

/** Upload slot for a file staff send in a conversation (or a quick-reply image). */
export async function createPatientMediaUploadUrl(args: {
  clinicId: string;
  conversationId: string;
  mimeType: string;
  size: number;
}): Promise<UploadTarget> {
  return uploadTarget({
    bucket: PATIENT_MEDIA_BUCKET,
    path: `${args.clinicId}/${args.conversationId}/${crypto.randomUUID()}.${extForMime(args.mimeType)}`,
    contentType: storedMime(args.mimeType),
    size: args.size,
    maxBytes: PATIENT_MEDIA_MAX_BYTES,
  });
}

/** Uploads patient media to the private bucket and returns its storage path. */
export async function uploadPatientMedia(args: UploadPatientMediaArgs): Promise<StoredMedia> {
  const { clinicId, conversationId, bytes, contentType } = args;
  const body = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const storedType = storedMime(contentType);
  const ext = extForMime(contentType);
  const path = `${clinicId}/${conversationId}/${crypto.randomUUID()}.${ext}`;

  await s3().put(PATIENT_MEDIA_BUCKET, path, body, storedType);
  return { path, contentType: baseMime(contentType), size: body.byteLength };
}

/** A stored object's real size and type, or null if it isn't there (the browser
 *  upload never landed) or storage can't be reached. */
export async function statPatientMedia(
  path: string
): Promise<{ size: number; contentType: string } | null> {
  try {
    return await s3().head(PATIENT_MEDIA_BUCKET, path);
  } catch (err) {
    console.error(`[storage] failed to look up patient-media ${path}:`, err);
    return null;
  }
}

/**
 * Mints a short-lived signed URL for a stored object so a browser (dashboard or
 * chat bubble) can play it. Returns null if the object is missing — callers
 * render a "media unavailable" state rather than crash. (Signing alone never
 * contacts storage, hence the lookup.)
 */
export async function getPatientMediaSignedUrl(
  path: string,
  expiresIn: number = DEFAULT_SIGNED_URL_TTL
): Promise<string | null> {
  if (!(await statPatientMedia(path))) return null;
  return s3().presign("GET", PATIENT_MEDIA_BUCKET, path, { expiresIn });
}

/**
 * Downloads a stored object's bytes (server-side only — e.g. to forward a
 * TTS-generated reply to WhatsApp's media upload). Returns null on failure.
 */
export async function downloadPatientMedia(path: string): Promise<Buffer | null> {
  try {
    return (await s3().get(PATIENT_MEDIA_BUCKET, path))?.bytes ?? null;
  } catch (err) {
    console.error(`[storage] failed to download patient-media ${path}:`, err);
    return null;
  }
}

/** Deletes a stored object. Best-effort: logs and returns false on failure so a
 *  DB-row delete can still proceed (a stray object is harmless; a stuck row is
 *  not). Lives in the same private bucket as all patient media. */
export async function deletePatientMediaObject(path: string): Promise<boolean> {
  try {
    await s3().delete(PATIENT_MEDIA_BUCKET, path);
    return true;
  } catch (err) {
    console.error(`[storage] failed to delete patient-media ${path}:`, err);
    return false;
  }
}

// ─── Attachments (lab results, x-rays, documents) ──────────────────

/** The original filename's extension, lower-cased, if it has a sane one;
 *  otherwise derived from the mime type. Keeps a downloaded lab/x-ray file
 *  opening in the right app. */
function extForAttachment(fileName: string, mime: string): string {
  const dot = fileName.lastIndexOf(".");
  if (dot > 0 && dot < fileName.length - 1) {
    const ext = fileName.slice(dot + 1).toLowerCase();
    if (/^[a-z0-9]{1,8}$/.test(ext)) return ext;
  }
  return extForMime(mime);
}

/** Upper bound for one file on a visit or an operation case. */
export const ATTACHMENT_MAX_BYTES = 25 * 1024 * 1024; // 25 MB

/** What a file is attached to: a visit or an operation case. */
export interface AttachmentOwner {
  clinicId: string;
  kind: "appointments" | "operations";
  id: string;
}

const attachmentFolder = ({ clinicId, kind, id }: AttachmentOwner) => `${clinicId}/${kind}/${id}`;

/** Upload slot for a file on a visit or an operation case. */
export async function createAttachmentUploadUrl(
  owner: AttachmentOwner,
  file: { fileName: string; mimeType: string; size: number }
): Promise<UploadTarget> {
  const { fileName, mimeType, size } = file;
  return uploadTarget({
    bucket: PATIENT_MEDIA_BUCKET,
    path: `${attachmentFolder(owner)}/${crypto.randomUUID()}.${extForAttachment(fileName, mimeType)}`,
    contentType: storedMime(mimeType),
    size,
    maxBytes: ATTACHMENT_MAX_BYTES,
  });
}

/** Is this path one that `createAttachmentUploadUrl` gives out for `owner`? */
export function isAttachmentPathOf(owner: AttachmentOwner, path: string): boolean {
  const folder = `${attachmentFolder(owner)}/`;
  return (
    path.startsWith(folder) && /^[0-9a-f-]{36}\.[a-z0-9]{1,8}$/.test(path.slice(folder.length))
  );
}

// ─── Clinic branding assets (logos) ────────────────────────────────────────────

/** PUBLIC bucket for clinic branding (logos). Unlike patient media these are
 *  meant to be seen by anyone — favicons, link previews, the landing page — so
 *  they're served from a stable public URL that is stored on `Clinic.logoUrl`. */
export const CLINIC_ASSETS_BUCKET = process.env.CLINIC_ASSETS_BUCKET ?? "clinic-assets";

/** Image types accepted as a clinic logo. */
export const CLINIC_LOGO_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "image/x-icon",
  "image/vnd.microsoft.icon",
] as const;

/** Upper bound for one logo file. */
export const CLINIC_LOGO_MAX_BYTES = 2 * 1024 * 1024; // 2 MB

const LOGO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
};

export const isClinicLogoType = (mimeType: string): boolean =>
  Object.hasOwn(LOGO_EXT, baseMime(mimeType));

/**
 * Mints a one-time signed upload URL for a clinic logo, so the platform admin's
 * browser uploads straight to Storage. Returns the object's PUBLIC url too —
 * that's what gets saved on the clinic once the upload lands.
 *
 * Layout: `logos/<scope>/<uuid>.<ext>` — scope is the clinic id when editing an
 * existing clinic, or "new" while the clinic is still being created.
 */
export async function createClinicLogoUploadUrl(args: {
  scope: string;
  mimeType: string;
  size: number;
}): Promise<UploadTarget & { publicUrl: string }> {
  const ext = LOGO_EXT[baseMime(args.mimeType)];
  if (!ext) throw new Error(`not a logo type: ${args.mimeType}`);
  const publicBase = requireEnv("CLINIC_ASSETS_PUBLIC_URL").replace(/\/+$/, "");
  const target = uploadTarget({
    bucket: CLINIC_ASSETS_BUCKET,
    path: `logos/${args.scope}/${crypto.randomUUID()}.${ext}`,
    contentType: baseMime(args.mimeType),
    size: args.size,
    maxBytes: CLINIC_LOGO_MAX_BYTES,
  });
  return { ...target, publicUrl: `${publicBase}/${target.path}` };
}
