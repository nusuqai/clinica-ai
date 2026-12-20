import "server-only";
import sharp from "sharp";
import type { WebsiteMedia } from "@prisma/client";
import { videoEmbed } from "@/lib/website/video";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UploadTarget } from "@/lib/supabase/storage";
import { err, ok, type Result } from "./_result";

/**
 * Pictures and videos for a clinic's website. They sit in their own public
 * bucket, never with patient files. The table keeps the path and what we know
 * about each file.
 */
const BUCKET = "website-media";
const VIDEO_EXT: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm" };
const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
const MB = 1024 * 1024;
const LIMIT = { IMAGE: 10 * MB, VIDEO: 50 * MB };
/** Wider than any screen shows it; phones' 12-megapixel photos shrink to this. */
const MAX_SIDE = 2000;
const CACHE_SECONDS = String(60 * 60 * 24 * 365);

export interface MediaItem {
  id: string;
  kind: "image" | "video";
  url: string;
  label: string;
  width: number | null;
  height: number | null;
  sizeBytes: number | null;
  /** A link to another service, not a file of ours. */
  linked: boolean;
}

const view = (m: WebsiteMedia): MediaItem => ({
  id: m.id,
  kind: m.kind === "IMAGE" ? "image" : "video",
  url: m.url,
  label: m.alt,
  width: m.width,
  height: m.height,
  sizeBytes: m.sizeBytes,
  linked: !m.path,
});

let bucketReady = false;
async function storage() {
  const supabase = createAdminClient();
  if (!bucketReady) {
    const { data } = await supabase.storage.getBucket(BUCKET);
    if (!data) {
      const { error } = await supabase.storage.createBucket(BUCKET, {
        public: true,
        fileSizeLimit: LIMIT.VIDEO,
        allowedMimeTypes: [...IMAGE_MIMES, ...Object.keys(VIDEO_EXT)],
      });
      if (error && !/already exists/i.test(error.message)) throw error;
    }
    bucketReady = true;
  }
  return supabase.storage.from(BUCKET);
}

export async function listMedia(clinicId: string): Promise<MediaItem[]> {
  const rows = await prisma.websiteMedia.findMany({
    where: { clinicId },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(view);
}

/** What each picture shows, by address, for screen readers and search engines. */
export async function mediaAlts(clinicId: string): Promise<Record<string, string>> {
  const rows = await prisma.websiteMedia.findMany({
    where: { clinicId, kind: "IMAGE", alt: { not: "" } },
    select: { url: true, alt: true },
  });
  return Object.fromEntries(rows.map((r) => [r.url, r.alt]));
}

/** Step 1: a one-time address the browser sends the file to. */
export async function startUpload(
  clinicId: string,
  file: { type: string; size: number }
): Promise<Result<UploadTarget>> {
  const type = file.type.split(";")[0].toLowerCase();
  const image = IMAGE_MIMES.includes(type);
  if (!image && !(type in VIDEO_EXT))
    return err("الصور المسموحة JPG وPNG وWEBP، والفيديو MP4 أو WEBM.");
  if (file.size > (image ? LIMIT.IMAGE : LIMIT.VIDEO))
    return err(image ? "الصورة أكبر من ١٠ ميجابايت." : "الفيديو أكبر من ٥٠ ميجابايت.");
  const name = crypto.randomUUID();
  // A picture is made smaller in step 2, so its first copy is only a visitor.
  const path = image ? `${clinicId}/raw/${name}` : `${clinicId}/${name}.${VIDEO_EXT[type]}`;
  const { data, error } = await (await storage()).createSignedUploadUrl(path);
  if (error || !data?.token) return err("تعذّر بدء الرفع. أعد المحاولة.");
  return ok({ path, token: data.token, bucket: BUCKET });
}

/** Step 2: the file arrived. Pictures are resized and turned into WebP here. */
export async function finishUpload(
  clinicId: string,
  path: string,
  label: string
): Promise<Result<MediaItem>> {
  if (!path.startsWith(`${clinicId}/`) || path.includes("..")) return err("ملف غير صالح.");
  const files = await storage();
  const save = async (
    data: Pick<WebsiteMedia, "kind" | "width" | "height" | "sizeBytes"> & { path: string }
  ) => {
    const { publicUrl } = files.getPublicUrl(data.path).data;
    const row = await prisma.websiteMedia.create({
      data: { ...data, clinicId, url: publicUrl, alt: label.slice(0, 200) },
    });
    return ok(view(row));
  };

  if (!path.startsWith(`${clinicId}/raw/`)) {
    const { data, error } = await files.info(path);
    if (error || !data) return err("لم يصل الملف. أعد الرفع.");
    return save({ kind: "VIDEO", path, width: null, height: null, sizeBytes: data.size ?? null });
  }

  const { data: raw, error } = await files.download(path);
  if (error || !raw) return err("لم يصل الملف. أعد الرفع.");
  try {
    const { data, info } = await sharp(Buffer.from(await raw.arrayBuffer()), { animated: true })
      .rotate()
      .resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    const final = `${clinicId}/${crypto.randomUUID()}.webp`;
    const { error: failed } = await files.upload(final, data, {
      contentType: "image/webp",
      cacheControl: CACHE_SECONDS,
    });
    if (failed) return err("تعذّر حفظ الصورة. أعد المحاولة.");
    return save({
      kind: "IMAGE",
      path: final,
      width: info.width,
      height: info.pageHeight ?? info.height,
      sizeBytes: info.size,
    });
  } catch {
    return err("الملف ليس صورة يمكن قراءتها.");
  } finally {
    await files.remove([path]);
  }
}

/** A video or picture that stays where it is: YouTube, Instagram, another site. */
export async function addMediaLink(
  clinicId: string,
  kind: "image" | "video",
  url: string
): Promise<Result<MediaItem>> {
  const link = url.trim();
  if (!/^https:\/\/\S+$/i.test(link) || !URL.canParse(link))
    return err("اكتب رابطًا كاملًا يبدأ بـ https://");
  const plays = !!videoEmbed(link);
  if (kind === "image" && plays) return err("هذا رابط فيديو. ضع هنا رابط صورة.");
  // Any other page would show an empty player to visitors.
  if (kind === "video" && !plays && !/\.(mp4|webm|mov|m4v)$/i.test(new URL(link).pathname))
    return err("هذا الرابط ليس لفيديو. استخدم رابط يوتيوب أو إنستجرام أو Vimeo، أو ملف MP4.");
  const row = await prisma.websiteMedia.upsert({
    where: { clinicId_url: { clinicId, url: link } },
    create: { clinicId, kind: kind === "image" ? "IMAGE" : "VIDEO", url: link },
    update: {},
  });
  return ok(view(row));
}

export async function renameMedia(clinicId: string, id: string, label: string) {
  await prisma.websiteMedia.updateMany({
    where: { id, clinicId },
    data: { alt: label.trim().slice(0, 200) },
  });
}

/** Where a file is shown. Versions that are not live are left out. */
async function usesOf(clinicId: string, url: string): Promise<string[]> {
  const at = { clinicId };
  const [site, doctors, services, specialties, reviews, cases] = await Promise.all([
    prisma.website.findUnique({
      where: at,
      select: { draft: true, published: { select: { content: true } } },
    }),
    prisma.doctor.count({ where: { ...at, photoUrl: url } }),
    prisma.service.count({ where: { ...at, imageUrl: url } }),
    prisma.specialty.count({ where: { ...at, imageUrl: url } }),
    prisma.clinicReview.count({ where: { ...at, photoUrl: url } }),
    prisma.clinicCase.count({ where: { ...at, OR: [{ beforeUrl: url }, { afterUrl: url }] } }),
  ]);
  const within = (json: unknown) => !!json && JSON.stringify(json).includes(JSON.stringify(url));
  return [
    within(site?.published?.content) && "الموقع المنشور",
    within(site?.draft) && "المسودة",
    doctors && "الأطباء",
    services && "الخدمات",
    specialties && "التخصصات",
    reviews && "الآراء",
    cases && "قبل وبعد",
  ].filter((x): x is string => !!x);
}

export async function deleteMedia(clinicId: string, id: string): Promise<Result<void>> {
  const media = await prisma.websiteMedia.findFirst({ where: { id, clinicId } });
  if (!media) return ok(undefined);
  const uses = await usesOf(clinicId, media.url);
  if (uses.length) return err(`الملف مستخدم في: ${uses.join("، ")}. غيّره هناك أولًا.`);
  if (media.path) await (await storage()).remove([media.path]);
  await prisma.websiteMedia.delete({ where: { id } });
  return ok(undefined);
}
