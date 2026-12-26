import "#server-only";
import { prisma } from "../../lib/prisma";
import {
  createPatientMediaUploadUrl,
  deletePatientMediaObject,
  statPatientMedia,
  type UploadTarget,
} from "../../lib/storage";
import type { QuickReplyInput } from "../../lib/validations/quick-replies";
import { err, ok, type Result } from "./_result";

// The clinic's pool of saved replies. Anyone with `messages` can browse and use them;
// changing them needs `quick_replies`.

/** Images live under <clinicId>/quick-replies/ in the patient-media bucket. */
const FOLDER = "quick-replies";
const NOT_FOUND = "الرد غير موجود";

export interface QuickReplyItem {
  id: string;
  title: string;
  content: string;
  category: string | null;
  hasMedia: boolean;
  mediaMimeType: string | null;
  mediaWidth: number | null;
  mediaHeight: number | null;
  usageCount: number;
  /** ISO. Also the image's version, so a replaced one isn't served from cache. */
  updatedAt: string;
}

export async function listQuickReplies(clinicId: string): Promise<QuickReplyItem[]> {
  const rows = await prisma.quickReply.findMany({
    where: { clinicId },
    // Most used first — the pool is about speed.
    orderBy: [{ usageCount: "desc" }, { updatedAt: "desc" }],
  });
  return rows.map((q) => ({
    id: q.id,
    title: q.title,
    content: q.content,
    category: q.category,
    hasMedia: !!q.mediaPath,
    mediaMimeType: q.mediaMimeType,
    mediaWidth: q.mediaWidth,
    mediaHeight: q.mediaHeight,
    usageCount: q.usageCount,
    updatedAt: q.updatedAt.toISOString(),
  }));
}

/** Where the browser uploads a reply's image to. */
export async function createQuickReplyUpload(
  clinicId: string,
  file: { mimeType: string; size: number }
): Promise<UploadTarget> {
  return createPatientMediaUploadUrl({ clinicId, conversationId: FOLDER, ...file });
}

/** Where the reply's image is stored; null when it has none. */
export async function quickReplyMediaPath(clinicId: string, id: string): Promise<string | null> {
  const row = await prisma.quickReply.findFirst({
    where: { id, clinicId },
    select: { mediaPath: true },
  });
  return row?.mediaPath ?? null;
}

/** Refuses an image that isn't this clinic's, or whose upload never finished. */
async function checkMedia(clinicId: string, media: QuickReplyInput["media"]) {
  if (!media) return ok(undefined);
  if (!media.path.startsWith(`${clinicId}/${FOLDER}/`)) return err("الصورة غير صالحة");
  return (await statPatientMedia(media.path)) ? ok(undefined) : err("لم يكتمل رفع الصورة");
}

const mediaColumns = (media: QuickReplyInput["media"]) => ({
  mediaPath: media?.path ?? null,
  mediaMimeType: media?.mimeType ?? null,
  mediaWidth: media?.width ?? null,
  mediaHeight: media?.height ?? null,
});

export async function createQuickReply(
  clinicId: string,
  createdById: string,
  { title, content, category, media }: QuickReplyInput
): Promise<Result<{ id: string }>> {
  if (!content && !media) return err("نص الرد مطلوب");
  const checked = await checkMedia(clinicId, media);
  if (!checked.ok) return checked;
  const { id } = await prisma.quickReply.create({
    data: { clinicId, title, content, category, createdById, ...mediaColumns(media) },
    select: { id: true },
  });
  return ok({ id });
}

export async function updateQuickReply(
  clinicId: string,
  id: string,
  { title, content, category, media, removeMedia }: QuickReplyInput
): Promise<Result<void>> {
  const existing = await prisma.quickReply.findFirst({ where: { id, clinicId } });
  if (!existing) return err(NOT_FOUND);
  const replacing = !!media || !!removeMedia;
  // An image already on the reply is enough content by itself.
  if (!content && !media && (replacing || !existing.mediaPath)) return err("نص الرد مطلوب");
  const checked = await checkMedia(clinicId, media);
  if (!checked.ok) return checked;

  await prisma.quickReply.update({
    where: { id },
    data: { title, content, category, ...(replacing && mediaColumns(media)) },
  });
  // Sent messages hold their own copy, so the old object can go.
  if (replacing && existing.mediaPath && existing.mediaPath !== media?.path) {
    await deletePatientMediaObject(existing.mediaPath).catch(() => {});
  }
  return ok(undefined);
}

export async function deleteQuickReply(clinicId: string, id: string): Promise<Result<void>> {
  const existing = await prisma.quickReply.findFirst({ where: { id, clinicId } });
  if (!existing) return err(NOT_FOUND);
  await prisma.quickReply.delete({ where: { id } });
  if (existing.mediaPath) await deletePatientMediaObject(existing.mediaPath).catch(() => {});
  return ok(undefined);
}
