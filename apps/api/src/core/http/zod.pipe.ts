import { BadRequestException, type PipeTransform } from "@nestjs/common";
import type { z } from "zod";

/** Validates one input: `@Body(new ZodPipe(schema)) body: z.infer<typeof schema>`. */
export class ZodPipe<T extends z.ZodType> implements PipeTransform<unknown, z.infer<T>> {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.infer<T> {
    const parsed = this.schema.safeParse(value);
    if (parsed.success) return parsed.data;
    // Schemas carry Arabic messages written for the user; show the first one.
    throw new BadRequestException(parsed.error.issues[0]?.message ?? "بيانات غير صالحة");
  }
}
