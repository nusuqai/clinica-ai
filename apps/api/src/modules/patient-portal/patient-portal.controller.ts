import { Body, Controller, Get, HttpCode, Post, Put, Query } from "@nestjs/common";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { pageRequest } from "@clinica/core/lib/pagination";
import * as schemas from "@clinica/core/lib/validations/booking";
import { patientProfileSelfSchema } from "@clinica/core/lib/validations/public";
import { ownProfile } from "@clinica/core/server/screens/patient";
import { patientHome } from "@clinica/core/server/screens/site";
import { saveAnswers } from "@clinica/core/server/services/health-profile";
import { purchasePackage } from "@clinica/core/server/services/packages";
import * as Portal from "@clinica/core/server/services/patientPortal";
import { listPatientRecordsPage } from "@clinica/core/server/services/treatments";
import { updatePatientProfile } from "@clinica/core/server/services/users";
import { ClinicMember, Ctx } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { mustFind, unwrap } from "../../core/http/result";
import { pageSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

const HISTORY_PER_PAGE = 10;
const INVALID = "بيانات غير صالحة";

/** A doctor or day that isn't well formed is ignored by the query. */
const historySchema = pageSchema.extend({
  doctorId: z.string(INVALID).optional(),
  date: z.string(INVALID).optional(),
});
const recordsSchema = historySchema.extend({ query: z.string(INVALID).max(200).optional() });

/** Everything here is the signed-in patient's own. */
@Controller("my")
@ClinicMember("PATIENT")
export class PatientPortalController {
  /** Their part of the clinic's home page. */
  @Get("home")
  home(@Ctx() { user, clinic }: ClinicContext) {
    return patientHome(clinic.id, user.id);
  }

  @Get("profile")
  profile(@Ctx() { user, clinic }: ClinicContext) {
    return ownProfile(clinic.id, user.id);
  }

  @Put("profile")
  async updateProfile(
    @Ctx() { user, clinic }: ClinicContext,
    @Body(new ZodPipe(patientProfileSelfSchema)) body: z.infer<typeof patientProfileSelfSchema>
  ) {
    unwrap(await updatePatientProfile(user.id, clinic.id, body));
  }

  // ─── Appointments ───────────────────────────────────────────────────────────

  /** Waits for the clinic to confirm it. */
  @Post("appointments")
  async book(
    @Ctx() { user, clinic }: ClinicContext,
    @Body(new ZodPipe(schemas.bookOwnSchema)) body: z.infer<typeof schemas.bookOwnSchema>
  ) {
    return unwrap(await Portal.bookOwn(clinic.id, user.id, body));
  }

  @Post("appointments/:id/cancel")
  @HttpCode(200)
  async cancel(@Ctx() { user, clinic }: ClinicContext, @Id() id: string) {
    mustFind(await Portal.isOwnVisit(user.id, id), "الموعد غير موجود");
    unwrap(await Portal.cancelOwn(clinic.id, id));
  }

  // ─── History ────────────────────────────────────────────────────────────────

  @Get("visits")
  visits(
    @Ctx() { user, clinic }: ClinicContext,
    @Query(new ZodPipe(historySchema)) { page, ...filters }: z.infer<typeof historySchema>
  ) {
    const req = pageRequest(page, HISTORY_PER_PAGE);
    return Portal.listPastVisits(clinic.id, user.id, filters, req);
  }

  @Get("records")
  records(
    @Ctx() { user, clinic }: ClinicContext,
    @Query(new ZodPipe(recordsSchema)) { page, ...filters }: z.infer<typeof recordsSchema>
  ) {
    const req = pageRequest(page, HISTORY_PER_PAGE);
    return listPatientRecordsPage({ clinicId: clinic.id, patientId: user.id }, filters, req);
  }

  // ─── Health profile ─────────────────────────────────────────────────────────

  /** What to ask before their first booking here. */
  @Get("booking-questions")
  questions(@Ctx() { user, clinic }: ClinicContext) {
    return Portal.bookingQuestions(clinic.id, user.id);
  }

  @Put("health-answers")
  async answer(
    @Ctx() { user, clinic }: ClinicContext,
    @Body(new ZodPipe(schemas.healthAnswersSchema))
    { answers }: z.infer<typeof schemas.healthAnswersSchema>
  ) {
    const by = { source: "PATIENT", actorId: user.id } as const;
    unwrap(await saveAnswers({ clinicId: clinic.id, patientId: user.id, answers, ...by }));
  }

  // ─── Packages ───────────────────────────────────────────────────────────────

  /** Theirs at once, but unpaid until the clinic takes the money. */
  @Post("packages")
  async requestPackage(
    @Ctx() { user, clinic }: ClinicContext,
    @Body(new ZodPipe(schemas.requestPackageSchema))
    body: z.infer<typeof schemas.requestPackageSchema>
  ) {
    const res = await purchasePackage({
      ...body,
      clinicId: clinic.id,
      patientId: user.id,
      soldById: null,
      paid: false,
      note: "طلبها المريض من الموقع",
    });
    return { id: unwrap(res).id };
  }
}
