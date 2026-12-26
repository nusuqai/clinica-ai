import { z } from "zod";

export const activeSchema = z.object({ isActive: z.boolean("بيانات غير صالحة") });
export const enabledSchema = z.object({ enabled: z.boolean("بيانات غير صالحة") });
