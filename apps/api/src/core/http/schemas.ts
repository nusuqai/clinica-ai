import { z } from "zod";

export const activeSchema = z.object({ isActive: z.boolean("بيانات غير صالحة") });
export const enabledSchema = z.object({ enabled: z.boolean("بيانات غير صالحة") });
/** `?page=2`: extend it with the list's own filters. `pageRequest` clamps the number. */
export const pageSchema = z.object({ page: z.coerce.number("بيانات غير صالحة").optional() });
