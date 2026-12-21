import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { prisma } from "../../lib/prisma";
import {
  assertTestDatabase,
  closeDb,
  makeBookableSlot,
  makeClinic,
  makeMember,
} from "../../testing/db";
import type { TestClinic } from "../../testing/db";
import { bookSlotAppointment } from "./booking";

let a: TestClinic;
let b: TestClinic;
before(async () => {
  assertTestDatabase();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
});
after(closeDb);

const patient = () => makeMember(a.id, { role: "PATIENT" });

test("booking takes the slot and snapshots the price", async () => {
  const { slot, service } = await makeBookableSlot(a);
  const res = await bookSlotAppointment({
    patientId: (await patient()).id,
    slotId: slot.id,
    clinicId: a.id,
    items: [{ serviceId: service.id }],
  });
  assert.ok(res.ok, res.ok ? "" : res.error);
  const saved = await prisma.appointment.findUniqueOrThrow({
    where: { id: res.data.id },
    include: { items: true },
  });
  assert.equal(saved.clinicId, a.id);
  assert.equal(Number(saved.estimatedTotal), 200);
  assert.equal(saved.items.length, 1);
  const held = await prisma.slot.findUniqueOrThrow({ where: { id: slot.id } });
  assert.equal(held.heldById, saved.id);
});

test("many patients racing for one slot: exactly one gets it", async () => {
  const { slot, service } = await makeBookableSlot(a);
  const patients = await Promise.all(Array.from({ length: 6 }, patient));
  const results = await Promise.all(
    patients.map((p) =>
      bookSlotAppointment({
        patientId: p.id,
        slotId: slot.id,
        clinicId: a.id,
        items: [{ serviceId: service.id }],
      })
    )
  );
  assert.equal(results.filter((r) => r.ok).length, 1);
  assert.equal(await prisma.appointment.count({ where: { slotId: slot.id } }), 1);
});

test("a slot can't be booked from another clinic or outside the staff's branches", async () => {
  const { slot, service } = await makeBookableSlot(a);
  const base = {
    patientId: (await patient()).id,
    slotId: slot.id,
    items: [{ serviceId: service.id }],
  };
  assert.equal((await bookSlotAppointment({ ...base, clinicId: b.id })).ok, false);
  assert.equal(
    (await bookSlotAppointment({ ...base, clinicId: a.id, branchScope: [a.branchB.id] })).ok,
    false
  );
  assert.equal(await prisma.appointment.count({ where: { slotId: slot.id } }), 0);
});
