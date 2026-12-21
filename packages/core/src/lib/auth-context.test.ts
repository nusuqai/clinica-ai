import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { assertTestDatabase, closeDb, makeClinic, makeMember, makeProfile } from "../testing/db";
import type { TestClinic } from "../testing/db";
import { can, findActiveClinic, loadCurrentUser, resolveClinicContext } from "./auth-context";
import { PERMISSIONS } from "./permissions";

let a: TestClinic;
let b: TestClinic;
before(async () => {
  assertTestDatabase();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
});
after(closeDb);

async function contextFor(userId: string, slug: string) {
  const [user, clinic] = await Promise.all([loadCurrentUser(userId, ""), findActiveClinic(slug)]);
  return user && clinic ? resolveClinicContext(user, clinic) : null;
}

test("an admin of one clinic has no access to another", async () => {
  const admin = await makeMember(a.id, { role: "ADMIN" });
  const own = await contextFor(admin.id, a.slug);
  assert.deepEqual(own?.permissions, [...PERMISSIONS]);
  assert.equal(own?.viaPlatformAdmin, false);
  assert.equal(await contextFor(admin.id, b.slug), null);
});

test("staff hold exactly their role's permissions, unknown keys dropped", async () => {
  const staff = await makeMember(a.id, { role: "STAFF", permissions: ["patients", "bogus"] });
  const ctx = await contextFor(staff.id, a.slug);
  assert.deepEqual(ctx?.permissions, ["patients"]);
  assert.equal(can(ctx, "patients"), true);
  assert.equal(can(ctx, "messages"), false);
  assert.equal(ctx?.branchIds, null);
});

test("branch-limited staff carry their branches, and an empty list stays a limit", async () => {
  const permissions = ["appointments"];
  const one = await makeMember(a.id, { role: "STAFF", permissions, branchIds: [a.branchA.id] });
  const none = await makeMember(a.id, { role: "STAFF", permissions, branchIds: [] });
  assert.deepEqual((await contextFor(one.id, a.slug))?.branchIds, [a.branchA.id]);
  assert.deepEqual((await contextFor(none.id, a.slug))?.branchIds, []);
});

test("doctors and patients hold no dashboard permissions", async () => {
  for (const role of ["DOCTOR", "PATIENT"] as const) {
    const member = await makeMember(a.id, { role });
    assert.deepEqual((await contextFor(member.id, a.slug))?.permissions, []);
  }
});

test("a platform admin acts as admin anywhere, and is flagged as such", async () => {
  const admin = await makeProfile({ isPlatformAdmin: true });
  const ctx = await contextFor(admin.id, b.slug);
  assert.equal(ctx?.role, "ADMIN");
  assert.equal(ctx?.viaPlatformAdmin, true);
});

test("an inactive clinic is not found, even for its admin", async () => {
  const closed = await makeClinic({ isActive: false });
  const admin = await makeMember(closed.id, { role: "ADMIN" });
  assert.equal(await contextFor(admin.id, closed.slug), null);
});
