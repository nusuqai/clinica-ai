import { createClient } from "@/lib/supabase/client";
import { recordSiteImageAction, siteImageUploadAction } from "@/server/actions/site";

// Uploads a picture for a clinic website from the editor: the photo is sized
// down in the browser first (a phone photo is far larger than a page needs),
// then sent straight to Storage through a signed upload slot.

const MAX_EDGE = 2000;
const MAX_BYTES = 2 * 1024 * 1024;

export type UploadResult =
  { ok: true; url: string; width: number; height: number } | { ok: false; error: string };

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** The image as WebP, no larger than MAX_EDGE on its long side and under the size limit. */
async function prepare(file: File): Promise<{ blob: Blob; width: number; height: number } | null> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  for (const quality of [0.86, 0.74, 0.6]) {
    const blob = await toBlob(canvas, "image/webp", quality);
    if (blob && blob.size <= MAX_BYTES) return { blob, width, height };
  }
  return null;
}

export async function uploadSiteImage(clinicId: string, file: File): Promise<UploadResult> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    return { ok: false, error: "استخدم صورة بصيغة JPG أو PNG أو WEBP." };
  }
  const image = await prepare(file);
  if (!image) return { ok: false, error: "تعذّرت قراءة الصورة، أو أن حجمها كبير جداً." };
  const slot = await siteImageUploadAction({
    clinicId,
    mimeType: image.blob.type,
    size: image.blob.size,
  });
  if (!slot.ok) return slot;
  const { error } = await createClient()
    .storage.from(slot.data.bucket)
    .uploadToSignedUrl(slot.data.path, slot.data.token, image.blob, {
      contentType: image.blob.type,
    });
  if (error) return { ok: false, error: "تعذّر رفع الصورة، حاول مرة أخرى." };
  await recordSiteImageAction({
    clinicId,
    path: slot.data.path,
    url: slot.data.publicUrl,
    width: image.width,
    height: image.height,
  });
  return { ok: true, url: slot.data.publicUrl, width: image.width, height: image.height };
}
