import type { UploadTarget } from "@clinica/core/lib/storage";

/**
 * Sends a file from the browser straight to file storage, using an upload slot
 * the server signed for exactly this file (its type and size). Returns false when
 * the upload fails, for any reason.
 */
export async function uploadToTarget(target: UploadTarget, file: Blob): Promise<boolean> {
  try {
    const res = await fetch(target.url, {
      method: "PUT",
      body: file,
      headers: { "content-type": target.contentType },
    });
    if (!res.ok) console.error("Storage upload failed:", res.status);
    return res.ok;
  } catch (err) {
    // Offline, or the bucket's CORS rules don't allow this site.
    console.error("Storage upload failed:", err);
    return false;
  }
}
