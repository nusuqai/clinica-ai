import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  findActiveClinic,
  loadCurrentUser,
  resolveClinicContext,
  type ClinicContext,
} from "../../lib/auth-context";
import { canAccessConversation, canAccessMessage } from "../../lib/inbox-scope";
import { prisma } from "../../lib/prisma";
import {
  assertTestDatabase,
  closeDb,
  makeBookableSlot,
  makeClinic,
  makeMember,
} from "../../testing/db";
import type { TestClinic } from "../../testing/db";
import { authorizeAppointmentStaffWrite, authorizeAppointmentView } from "./appointmentAccess";
import * as Scope from "./branchScope";
import { authorizePatientHistory } from "./treatmentAccess";

let a: TestClinic;
let b: TestClinic;
before(async () => {
  assertTestDatabase();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
});
after(closeDb);

async function ctxOf(clinic: TestClinic, options: Parameters<typeof makeMember>[1]) {
  const member = await makeMember(clinic.id, options);
  const [user, summary] = await Promise.all([
    loadCurrentUser(member.id, ""),
    findActiveClinic(clinic.slug),
  ]);
  return (await resolveClinicContext(user!, summary!)) as ClinicContext;
}

/** An appointment in clinic A, branch A. */
async function makeAppointment() {
  const { doctor, slot } = await makeBookableSlot(a);
  const patient = await makeMember(a.id, { role: "PATIENT" });
  const appointment = await prisma.appointment.create({
    data: {
      clinicId: a.id,
      branchId: a.branchA.id,
      patientId: patient.id,
      doctorId: doctor.id,
      slotId: slot.id,
    },
  });
  return { appointment, patient, doctor, slot };
}

test("row guards refuse another clinic's ids, whatever the branch scope", async () => {
  const { appointment, doctor, slot } = await makeAppointment();
  const checks: [string, (clinicId: string, scope: string[] | null) => Promise<boolean>][] = [
    ["appointment", (c, s) => Scope.appointmentInScope(appointment.id, c, s)],
    ["doctor", (c, s) => Scope.doctorInScope(doctor.id, c, s)],
    ["slot", (c, s) => Scope.slotInScope(slot.id, c, s)],
    ["branch", (c, s) => Scope.branchInScope(a.branchA.id, c, s)],
  ];
  for (const [name, check] of checks) {
    assert.equal(await check(a.id, null), true, `${name}: own clinic`);
    assert.equal(await check(a.id, [a.branchA.id]), true, `${name}: own branch`);
    assert.equal(await check(a.id, [a.branchB.id]), false, `${name}: other branch`);
    assert.equal(await check(a.id, []), false, `${name}: no branches`);
    assert.equal(await check(b.id, null), false, `${name}: other clinic`);
    assert.equal(await check(b.id, [a.branchA.id]), false, `${name}: other clinic, right branch`);
  }
});

test("appointment pages open only for the right people", async () => {
  const { appointment, patient } = await makeAppointment();
  const view = (ctx: ClinicContext | null) => authorizeAppointmentView(ctx, appointment.id);
  const staff = (permissions: string[], branchIds?: string[]) =>
    ctxOf(a, { role: "STAFF", permissions, branchIds });

  assert.equal((await view(null)).ok, false, "signed out");
  assert.equal((await view(await ctxOf(b, { role: "ADMIN" }))).ok, false, "other clinic's admin");
  assert.equal((await view(await ctxOf(a, { role: "PATIENT" }))).ok, false, "another patient");
  assert.equal((await view(await ctxOf(a, { role: "DOCTOR" }))).ok, false, "another doctor");
  assert.equal((await view(await staff(["offers"]))).ok, false, "staff without the permission");
  assert.equal(
    (await view(await staff(["appointments"], [a.branchB.id]))).ok,
    false,
    "other branch"
  );

  const booking = await view(await staff(["appointments"], [a.branchA.id]));
  assert.ok(booking.ok);
  assert.equal(booking.canViewRecords, false, "booking staff don't see medical records");

  const [user, clinic] = await Promise.all([
    loadCurrentUser(patient.id, ""),
    findActiveClinic(a.slug),
  ]);
  const own = await resolveClinicContext(user!, clinic!);
  const mine = await view(own);
  assert.ok(mine.ok);
  assert.equal(mine.canEdit, false, "patients read only");
  assert.equal((await authorizeAppointmentStaffWrite(own, appointment.id)).ok, false);
});

test("medical history is closed to other clinics, patients and untreating doctors", async () => {
  const { patient } = await makeAppointment();
  const read = (ctx: ClinicContext) => authorizePatientHistory(ctx, patient.id);
  assert.equal((await read(await ctxOf(a, { role: "ADMIN" }))).ok, true);
  assert.equal((await read(await ctxOf(a, { role: "PATIENT" }))).ok, false);
  assert.equal((await read(await ctxOf(a, { role: "DOCTOR" }))).ok, false);
  // Allowed for its own clinic, so the clinic id it returns must be B's: that
  // is what every history query filters on.
  const other = await read(await ctxOf(b, { role: "ADMIN" }));
  assert.ok(other.ok);
  assert.equal(other.clinicId, b.id);
});

test("the inbox shows branch staff only their numbers, and never another clinic", async () => {
  const number = await prisma.whatsappConfig.create({
    data: { clinicId: a.id, branchId: a.branchA.id, webhookToken: crypto.randomUUID() },
  });
  const conversation = await prisma.conversation.create({
    data: { clinicId: a.id, channel: "WHATSAPP" },
  });
  const message = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      clinicId: a.id,
      senderType: "USER",
      content: "hi",
      whatsappConfigId: number.id,
    },
  });
  const sees = async (ctx: ClinicContext) => [
    await canAccessConversation(ctx, conversation.id),
    await canAccessMessage(ctx, message.id),
  ];
  const staff = (branchId: string) =>
    ctxOf(a, { role: "STAFF", permissions: ["messages"], branchIds: [branchId] });

  assert.deepEqual(await sees(await ctxOf(a, { role: "ADMIN" })), [true, true]);
  assert.deepEqual(await sees(await staff(a.branchA.id)), [true, true]);
  assert.deepEqual(await sees(await staff(a.branchB.id)), [false, false]);
  assert.deepEqual(await sees(await ctxOf(b, { role: "ADMIN" })), [false, false]);
});
