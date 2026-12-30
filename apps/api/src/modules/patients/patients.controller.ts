import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Query,
  UnprocessableEntityException,
} from "@nestjs/common";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import {
  newPatientSchema,
  patientEmailSchema,
  patientProfileSchema,
} from "@clinica/core/lib/validations/admin";
import { healthAnswersSchema } from "@clinica/core/lib/validations/booking";
import * as Admin from "@clinica/core/server/screens/admin";
import { saveAnswers } from "@clinica/core/server/services/health-profile";
import { setHomeBranch } from "@clinica/core/server/services/campaigns/audience";
import { createClinicPatient } from "@clinica/core/server/services/patients";
import { authorizePatientHistory } from "@clinica/core/server/services/treatmentAccess";
import * as Users from "@clinica/core/server/services/users";
import { ClinicMember, Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { allowed, mustFind, unwrap } from "../../core/http/result";
import { branchSchema, type BranchQuery } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

const homeBranchSchema = z.object({ branchId: z.guid("بيانات غير صالحة").nullable() });
const searchSchema = z.object({ query: z.string("بيانات غير صالحة").max(200) });

/** The clinic's patients, as its team manages them. The services refuse team accounts, so
 *  `patients` never becomes a way to change a colleague's login. */
@Controller("patients")
@RequirePermission("patients")
export class PatientsController {
  /** The patient picker of a booking or a new operation. */
  @Get("search")
  @RequirePermission("appointments", "operations")
  search(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(searchSchema)) { query }: z.infer<typeof searchSchema>
  ) {
    return Users.searchPatients(ctx.clinic.id, query);
  }

  @Get()
  list(@Ctx() ctx: ClinicContext, @Query(new ZodPipe(branchSchema)) { branch }: BranchQuery) {
    return Admin.patientsPage(ctx, branch);
  }

  @Get(":id")
  async detail(@Ctx() ctx: ClinicContext, @Id() id: string) {
    return unwrap(await Admin.patientPage(ctx, id));
  }

  /** By name and phone; an email also lets them sign in to the website. */
  @Post()
  async create(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(newPatientSchema)) body: z.infer<typeof newPatientSchema>
  ) {
    const res = await createClinicPatient({ clinicId: ctx.clinic.id, ...body });
    if (!res.ok) {
      const { error, existingPatientId } = res;
      throw new UnprocessableEntityException({
        message: error,
        ...(existingPatientId && { details: { existingPatientId } }),
      });
    }
    return {
      patientId: res.profileId,
      linked: !res.created,
      invited: res.invited,
      emailError: res.emailError,
    };
  }

  @Put(":id")
  async update(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(patientProfileSchema)) body: z.infer<typeof patientProfileSchema>
  ) {
    unwrap(await Users.updatePatientProfile(id, ctx.clinic.id, body));
  }

  /** Which branch's number sends them campaigns; null: the one they visit most. */
  @Put(":id/home-branch")
  async setHomeBranch(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(homeBranchSchema)) { branchId }: z.infer<typeof homeBranchSchema>
  ) {
    mustFind(await setHomeBranch(ctx.clinic.id, id, branchId), "المريض أو الفرع غير موجود");
  }

  /** Answers whether they were sent a link to set a password (`invited`), rather than one
   *  to confirm the new address. */
  @Put(":id/email")
  async changeEmail(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(patientEmailSchema)) body: z.infer<typeof patientEmailSchema>
  ) {
    return unwrap(await Users.changePatientEmail(id, ctx.clinic.id, body.email));
  }

  /** Their health profile, questions only the team sees included. For whoever may read their
   *  medical history; each change is kept with the editor's name. */
  @Put(":id/health-answers")
  @ClinicMember("ADMIN", "STAFF", "DOCTOR")
  async answerHealthQuestions(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(healthAnswersSchema)) { answers }: z.infer<typeof healthAnswersSchema>
  ) {
    const { clinicId } = allowed(await authorizePatientHistory(ctx, id));
    const by = { source: "STAFF", actorId: ctx.user.id } as const;
    unwrap(await saveAnswers({ clinicId, patientId: id, answers, ...by }));
  }
}
