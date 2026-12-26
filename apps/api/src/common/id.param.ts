import { NotFoundException, Param } from "@nestjs/common";
import { z } from "zod";

const guid = z.guid();

/** A row id in the path. One that can't exist is simply not found; Postgres would
 *  fail on it. */
export const Id = (name = "id") =>
  Param(name, {
    transform(value: unknown): string {
      const parsed = guid.safeParse(value);
      if (!parsed.success) throw new NotFoundException("العنصر غير موجود");
      return parsed.data;
    },
  });
