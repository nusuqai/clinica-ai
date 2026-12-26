import { z } from "zod";

// What the API takes for files attached to a visit or an operation case.

const INVALID = "بيانات غير صالحة";
const text = z.string(INVALID).max(1000, INVALID);

/** Asking for an upload slot. */
export const newFileSchema = z.object({
  fileName: text,
  mimeType: text,
  size: z.number(INVALID),
});
/** Recording the file once it is uploaded. */
export const uploadedFileSchema = z.object({ path: text, fileName: text, contentType: text });
export const fileNameSchema = z.object({ fileName: text });

export type NewFile = z.infer<typeof newFileSchema>;
export type UploadedFile = z.infer<typeof uploadedFileSchema>;
