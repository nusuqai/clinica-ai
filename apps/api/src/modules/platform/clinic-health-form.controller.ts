import { Body, Controller, Delete, Get, HttpCode, Post, Put } from "@nestjs/common";
import type { z } from "zod";
import {
  moveSchema,
  questionInputSchema,
  sectionInputSchema,
} from "@clinica/core/lib/health-profile";
import { clinicHealthTab } from "@clinica/core/server/screens/platform";
import * as Form from "@clinica/core/server/services/health-profile";
import { PlatformAdmin } from "../auth/access.decorators";
import { Target, type TargetClinic } from "../auth/target-clinic";
import { Id } from "../../core/http/id.param";
import { unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

/** The health questions a clinic asks its patients. Deleting something already answered
 *  archives it instead (`archived: true`), and it can be restored. */
@Controller("platform/clinics/:clinicId/health-form")
@PlatformAdmin()
export class ClinicHealthFormController {
  /** Archived questions too, and how many patients answered each. */
  @Get()
  form(@Target() { clinicId }: TargetClinic) {
    return clinicHealthTab(clinicId);
  }

  @Post("sections")
  async createSection(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(sectionInputSchema)) body: z.infer<typeof sectionInputSchema>
  ) {
    return unwrap(await Form.createSection(clinicId, body));
  }

  @Put("sections/:id")
  async updateSection(
    @Target() { clinicId }: TargetClinic,
    @Id() id: string,
    @Body(new ZodPipe(sectionInputSchema)) body: z.infer<typeof sectionInputSchema>
  ) {
    unwrap(await Form.updateSection(clinicId, id, body));
  }

  @Delete("sections/:id")
  async removeSection(@Target() { clinicId }: TargetClinic, @Id() id: string) {
    return unwrap(await Form.removeSection(clinicId, id));
  }

  @Post("sections/:id/restore")
  @HttpCode(200)
  async restoreSection(@Target() { clinicId }: TargetClinic, @Id() id: string) {
    unwrap(await Form.restoreSection(clinicId, id));
  }

  @Post("sections/:id/move")
  @HttpCode(200)
  async moveSection(
    @Target() { clinicId }: TargetClinic,
    @Id() id: string,
    @Body(new ZodPipe(moveSchema)) { dir }: z.infer<typeof moveSchema>
  ) {
    unwrap(await Form.moveSection(clinicId, id, dir));
  }

  @Post("questions")
  async createQuestion(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(questionInputSchema)) body: z.infer<typeof questionInputSchema>
  ) {
    return unwrap(await Form.createQuestion(clinicId, body));
  }

  @Put("questions/:id")
  async updateQuestion(
    @Target() { clinicId }: TargetClinic,
    @Id() id: string,
    @Body(new ZodPipe(questionInputSchema)) body: z.infer<typeof questionInputSchema>
  ) {
    unwrap(await Form.updateQuestion(clinicId, id, body));
  }

  @Delete("questions/:id")
  async removeQuestion(@Target() { clinicId }: TargetClinic, @Id() id: string) {
    return unwrap(await Form.removeQuestion(clinicId, id));
  }

  @Post("questions/:id/restore")
  @HttpCode(200)
  async restoreQuestion(@Target() { clinicId }: TargetClinic, @Id() id: string) {
    unwrap(await Form.restoreQuestion(clinicId, id));
  }

  @Post("questions/:id/move")
  @HttpCode(200)
  async moveQuestion(
    @Target() { clinicId }: TargetClinic,
    @Id() id: string,
    @Body(new ZodPipe(moveSchema)) { dir }: z.infer<typeof moveSchema>
  ) {
    unwrap(await Form.moveQuestion(clinicId, id, dir));
  }
}
