import "#server-only";
import type { z } from "zod";
import type { BranchScope } from "../../lib/branch-scope";
import { isDoctorSex, isDoctorTitle } from "../../lib/doctor-title";
import { prisma } from "../../lib/prisma";
import {
  NEW_SPECIALTY,
  type addDoctorSchema,
  type doctorProfileSchema,
  type editDoctorSchema,
} from "../../lib/validations/doctor";
import { ok, err, type Result } from "./_result";
import { mergeDoctorBranches } from "./branchScope";
import { createDoctor, createRule, deleteDoctor, updateDoctor } from "./doctors";
import { resolveSpecialtyId } from "./specialties";

// Saving the add / edit doctor forms, for a member who may be limited to some branches.

type DoctorInput = z.output<typeof editDoctorSchema>;

/** Creates a doctor together with the availability rules drafted for them: all or nothing,
 *  so that sending the form again doesn't make a duplicate. */
export async function createDoctorFromForm(
  clinicId: string,
  scope: BranchScope,
  input: z.output<typeof addDoctorSchema>
): Promise<Result<{ id: string }>> {
  const branches = await pickedBranches(clinicId, null, input.branchIds, scope);
  if (!branches.ok) return branches;
  // Without a branch of theirs, they'd create a doctor they can't see afterwards.
  if (scope !== null && branches.data.length === 0)
    return err("اختر فرعاً واحداً على الأقل من الفروع المسندة إليك");
  const specialty = await pickedSpecialty(clinicId, input);
  if (!specialty.ok) return specialty;

  const created = await createDoctor({
    ...doctorFields(input),
    clinicId,
    specialtyId: specialty.data,
    branchIds: branches.data,
  });
  if (!created.ok) return created;
  const { id } = created.data;
  for (const rule of input.rules) {
    // Brand new: no services yet to limit a rule to.
    const res = await createRule({ ...rule, serviceIds: [], doctorId: id, clinicId });
    if (res.ok) continue;
    await deleteDoctor(id);
    return err(`تعذّر إنشاء قاعدة التوفر: ${res.error}`);
  }
  return ok({ id });
}

/** Saves the edit form. The form has no phone field, so the phone stays as it is. */
export async function updateDoctorFromForm(
  clinicId: string,
  scope: BranchScope,
  doctorId: string,
  input: DoctorInput
): Promise<Result<void>> {
  const branches = await pickedBranches(clinicId, doctorId, input.branchIds, scope);
  if (!branches.ok) return branches;
  const specialty = await pickedSpecialty(clinicId, input);
  if (!specialty.ok) return specialty;
  return updateDoctor({
    ...doctorFields(input),
    doctorId,
    clinicId,
    specialtyId: specialty.data,
    branchIds: branches.data,
  });
}

/** Saves the doctor's own profile page. */
export async function updateOwnProfile(
  clinicId: string,
  doctorId: string,
  input: z.output<typeof doctorProfileSchema>
): Promise<Result<void>> {
  const specialty = await pickedSpecialty(clinicId, input);
  if (!specialty.ok) return specialty;
  return updateDoctor({
    doctorId,
    clinicId,
    fullName: input.fullName,
    phone: input.phone || null,
    specialtyId: specialty.data,
    bio: input.bio || null,
  });
}

function doctorFields(input: DoctorInput) {
  return {
    fullName: input.fullName,
    title: isDoctorTitle(input.title) ? input.title : null,
    sex: isDoctorSex(input.sex) ? input.sex : null,
    qualifications: input.qualifications || null,
    expertiseAreas: input.expertiseAreas || null,
    bio: input.bio || null,
    yearsOfExperience: input.yearsOfExperience ? Number(input.yearsOfExperience) : null,
    requiresAdvanceBooking: input.requiresAdvanceBooking,
    acceptsChildren: input.acceptsChildren,
  };
}

/** The branches the doctor ends up with. Those outside the member's own are kept. */
async function pickedBranches(
  clinicId: string,
  doctorId: string | null,
  picked: string[],
  scope: BranchScope
): Promise<Result<string[]>> {
  const ids = [...new Set(picked)];
  const known = await prisma.branch.count({ where: { id: { in: ids }, clinicId } });
  if (known !== ids.length) return err("أحد الفروع المحددة غير موجود");
  return ok(await mergeDoctorBranches(doctorId, ids, scope));
}

const pickedSpecialty = (
  clinicId: string,
  input: Pick<DoctorInput, "specialtyId" | "newSpecialtyName">
) =>
  resolveSpecialtyId(
    clinicId,
    input.specialtyId === NEW_SPECIALTY
      ? { newSpecialtyName: input.newSpecialtyName }
      : { specialtyId: input.specialtyId || null }
  );
