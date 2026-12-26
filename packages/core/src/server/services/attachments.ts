import "#server-only";
import { prisma } from "../../lib/prisma";
import {
  ATTACHMENT_MAX_BYTES,
  createAttachmentUploadUrl,
  deletePatientMediaObject,
  isAttachmentPathOf,
  statPatientMedia,
  type AttachmentOwner,
  type UploadTarget,
} from "../../lib/storage";
import type { NewFile, UploadedFile } from "../../lib/validations/attachments";
import { ok, err, type Result } from "./_result";

// Visit attachments — files (lab results, x-rays, documents) staff attach to an
// appointment from its detail page. The bytes live in the private patient-media
// bucket (see lib/storage.ts); these rows are pointers + metadata read
// back through short-lived signed URLs. Every query here is clinic-scoped.

export type AttachmentKind = "image" | "pdf" | "document";

/** Coarse category for the UI, from the mime type: image preview, a PDF badge,
 *  or a generic document. */
export function attachmentKind(mime: string): AttachmentKind {
  const base = mime.split(";")[0].trim().toLowerCase();
  if (base.startsWith("image/")) return "image";
  if (base === "application/pdf") return "pdf";
  return "document";
}

export interface AttachmentView {
  id: string;
  appointmentId: string;
  fileName: string;
  contentType: string;
  size: number;
  kind: AttachmentKind;
  createdAt: string;
  uploadedByName: string;
}

// ─── Uploading ────────────────────────────────────────────────────────────────

// The browser sends the bytes straight to storage: `startUpload` gives it a slot, and
// `finishUpload` checks what landed before anything records it.

const OPERATION_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];
const ALLOWED_TYPES: Record<AttachmentOwner["kind"], ReadonlySet<string>> = {
  operations: new Set(OPERATION_TYPES),
  appointments: new Set([
    ...OPERATION_TYPES,
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/csv",
  ]),
};
const UNSUPPORTED = "نوع الملف غير مدعوم";
const BAD_SIZE = "حجم الملف غير صالح";

/** The type without its parameters, or null when `kind` doesn't take it. */
function allowedType(kind: AttachmentOwner["kind"], mime: string): string | null {
  const base = mime.split(";")[0].trim().toLowerCase();
  return ALLOWED_TYPES[kind].has(base) ? base : null;
}

export async function startUpload(
  owner: AttachmentOwner,
  file: NewFile
): Promise<Result<UploadTarget>> {
  const mimeType = allowedType(owner.kind, file.mimeType);
  if (!mimeType) return err(UNSUPPORTED);
  if (!Number.isSafeInteger(file.size) || file.size <= 0 || file.size > ATTACHMENT_MAX_BYTES)
    return err(BAD_SIZE);
  return ok(await createAttachmentUploadUrl(owner, { ...file, mimeType }));
}

export interface StoredFile {
  storagePath: string;
  fileName: string;
  contentType: string;
  size: number;
}

export async function finishUpload(
  owner: AttachmentOwner,
  file: UploadedFile
): Promise<Result<StoredFile>> {
  const contentType = allowedType(owner.kind, file.contentType);
  if (!contentType) return err(UNSUPPORTED);
  if (!isAttachmentPathOf(owner, file.path)) return err("مسار غير صالح");
  // The size comes from storage, not the browser.
  const stored = await statPatientMedia(file.path);
  if (!stored) return err("لم يكتمل رفع الملف");
  if (stored.size > ATTACHMENT_MAX_BYTES) {
    await deletePatientMediaObject(file.path);
    return err(BAD_SIZE);
  }
  const fileName = cleanFileName(file.fileName) || "attachment";
  return ok({ storagePath: file.path, fileName, contentType, size: stored.size });
}

/** A display name: never a path (the object has its own), and not too long. */
function cleanFileName(name: string): string {
  return name
    .replace(/[/\\\r\n\t]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

// ─── Visit attachments ────────────────────────────────────────────────────────

/** One appointment's attachments, newest first, with the uploader's name. */
export async function listAppointmentAttachments(
  appointmentId: string,
  clinicId: string
): Promise<AttachmentView[]> {
  const rows = await prisma.appointmentAttachment.findMany({
    where: { appointmentId, clinicId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      appointmentId: true,
      fileName: true,
      contentType: true,
      size: true,
      kind: true,
      createdAt: true,
      uploadedBy: { select: { fullName: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    appointmentId: r.appointmentId,
    fileName: r.fileName,
    contentType: r.contentType,
    size: r.size,
    kind: r.kind as AttachmentKind,
    createdAt: r.createdAt.toISOString(),
    uploadedByName: r.uploadedBy.fullName,
  }));
}

/** Attachments for many appointments at once, grouped by `appointmentId` (newest
 *  first within each group) — so a patient's files can be shown next to their
 *  treatment records without an N+1. Clinic-scoped; appointments with none are
 *  simply absent from the returned map. */
export async function listAttachmentsForAppointments(
  appointmentIds: string[],
  clinicId: string
): Promise<Record<string, AttachmentView[]>> {
  if (appointmentIds.length === 0) return {};
  const rows = await prisma.appointmentAttachment.findMany({
    where: { clinicId, appointmentId: { in: appointmentIds } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      appointmentId: true,
      fileName: true,
      contentType: true,
      size: true,
      kind: true,
      createdAt: true,
      uploadedBy: { select: { fullName: true } },
    },
  });
  const grouped: Record<string, AttachmentView[]> = {};
  for (const r of rows) {
    (grouped[r.appointmentId] ??= []).push({
      id: r.id,
      appointmentId: r.appointmentId,
      fileName: r.fileName,
      contentType: r.contentType,
      size: r.size,
      kind: r.kind as AttachmentKind,
      createdAt: r.createdAt.toISOString(),
      uploadedByName: r.uploadedBy.fullName,
    });
  }
  return grouped;
}

/** Records an uploaded file (`finishUpload`) on a visit. */
export async function createAttachment(
  args: StoredFile & { clinicId: string; appointmentId: string; uploadedById: string }
): Promise<{ id: string }> {
  return prisma.appointmentAttachment.create({
    data: { ...args, kind: attachmentKind(args.contentType) },
    select: { id: true },
  });
}

/** One attachment row (with its storage path) — clinic-scoped. For read routes
 *  and delete. Returns null if it is not in this clinic. */
export async function getAttachment(attachmentId: string, clinicId: string) {
  return prisma.appointmentAttachment.findFirst({
    where: { id: attachmentId, clinicId },
    select: {
      id: true,
      appointmentId: true,
      storagePath: true,
      fileName: true,
      contentType: true,
    },
  });
}

type Attachment = NonNullable<Awaited<ReturnType<typeof getAttachment>>>;

/** Changes the name shown and used for the download, not the stored object. Keeps the
 *  file's extension when it was left out, so it still opens in the right app. */
export async function renameAttachment(file: Attachment, name: string): Promise<Result<void>> {
  let fileName = cleanFileName(name);
  if (!fileName) return err("اسم الملف غير صالح");
  const dot = file.fileName.lastIndexOf(".");
  const ext = dot > 0 ? file.fileName.slice(dot) : "";
  if (!fileName.toLowerCase().endsWith(ext.toLowerCase()))
    fileName = fileName.slice(0, 200 - ext.length) + ext;
  await prisma.appointmentAttachment.updateMany({ where: { id: file.id }, data: { fileName } });
  return ok(undefined);
}

/** Deletes the row, then the object. */
export async function deleteAttachment(file: Attachment): Promise<void> {
  await prisma.appointmentAttachment.deleteMany({ where: { id: file.id } });
  await deletePatientMediaObject(file.storagePath);
}
