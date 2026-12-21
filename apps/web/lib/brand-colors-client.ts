"use client";

import { brandColorsFromPixels, type BrandColors } from "@clinica/core/lib/brand-colors";

const SIZE = 96;

/**
 * Read a logo (an uploaded File or an image URL) in the browser and pick its
 * brand colours. Resolves null when the logo has no real colour or can't be
 * read (e.g. a URL served without CORS headers).
 */
export async function extractBrandColors(source: File | string): Promise<BrandColors | null> {
  const objectUrl = typeof source === "string" ? null : URL.createObjectURL(source);
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.src = objectUrl ?? (source as string);
    await img.decode();

    // Fit inside SIZE×SIZE, keeping the aspect ratio (SVGs may report 0×0).
    const w = img.naturalWidth || SIZE;
    const h = img.naturalHeight || SIZE;
    const scale = Math.min(1, SIZE / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * scale));
    const ch = Math.max(1, Math.round(h * scale));
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, cw, ch);
    return brandColorsFromPixels(ctx.getImageData(0, 0, cw, ch).data);
  } catch {
    return null;
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
