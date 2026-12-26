import { HttpException } from "@nestjs/common";
import type { Response } from "express";
import { getPatientMediaSignedUrl } from "@clinica/core/lib/storage";

/** Sends the browser to a private file through a short-lived link, so its path is never
 *  shown. Check who is asking first. */
export async function redirectToMedia(res: Response, storagePath: string): Promise<void> {
  const url = await getPatientMediaSignedUrl(storagePath);
  if (!url) throw new HttpException("media_unavailable", 502);
  res.redirect(url);
}
