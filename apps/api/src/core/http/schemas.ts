import { z } from "zod";

export const activeSchema = z.object({ isActive: z.boolean("بيانات غير صالحة") });
export const enabledSchema = z.object({ enabled: z.boolean("بيانات غير صالحة") });
/** `?branch=`: a list's branch filter. One that isn't well formed is no filter. */
export const branchSchema = z.object({ branch: z.guid().optional().catch(undefined) });
export type BranchQuery = z.infer<typeof branchSchema>;
/** `?page=2`: extend it with the list's own filters. `pageRequest` clamps the number. */
export const pageSchema = z.object({ page: z.coerce.number("بيانات غير صالحة").optional() });
