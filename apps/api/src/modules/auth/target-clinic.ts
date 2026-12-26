import {
  createParamDecorator,
  InternalServerErrorException,
  NotFoundException,
  type ExecutionContext,
} from "@nestjs/common";
import { z } from "zod";
import { clinicExists } from "@clinica/core/server/services/platformClinics";
import type { ApiRequest } from "../../core/http/request";

/** The clinic a route works on, and how much of it: null = every branch. */
export interface TargetClinic {
  clinicId: string;
  branchIds: readonly string[] | null;
}

const guid = z.guid();

/**
 * The clinic a route works on: the caller's own on the clinic's address, or, in the
 * platform console, the one named in the path (`platform/clinics/:clinicId/…`), whole; 404
 * when there is none. So one set of handlers can serve both, each under its own access rule.
 */
export const Target = createParamDecorator(
  async (_: unknown, host: ExecutionContext): Promise<TargetClinic> => {
    const req = host.switchToHttp().getRequest<ApiRequest>();
    const ctx = req.access?.ctx;
    if (ctx) return { clinicId: ctx.clinic.id, branchIds: ctx.branchIds };
    // The path names any clinic, so only the platform's own routes may go by it.
    if (!req.access?.user?.profile.isPlatformAdmin) {
      throw new InternalServerErrorException("@Target() needs a clinic or platform admin route");
    }
    const id = guid.safeParse(req.params.clinicId);
    if (!id.success || !(await clinicExists(id.data))) {
      throw new NotFoundException("العيادة غير موجودة");
    }
    return { clinicId: id.data, branchIds: null };
  }
);
