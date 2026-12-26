import { z } from "zod";
import { toFormData } from "../form-data";
import { ruleDraftSchema } from "./availability";

// The add/edit doctor modals, and the API routes they send to. Both share one shape (so
// they share one fields component); adding additionally requires a specialty and may carry
// drafted rules.

/** Specialty select value meaning "create a new specialty with the typed name". */
export const NEW_SPECIALTY = "__new__";

/** Empty, or a whole number. */
const optionalYears = z
  .string()
  .trim()
  .regex(/^\d{0,2}$/, "أدخل رقماً صحيحاً.");

const doctorFormBase = z.object({
  fullName: z.string().trim().min(1, "أدخل اسم الطبيب."),
  title: z.string(),
  sex: z.string(),
  /** "" (none), NEW_SPECIALTY, or the id of one. */
  specialtyId: z.union([z.literal(""), z.literal(NEW_SPECIALTY), z.guid()], "اختر التخصص."),
  newSpecialtyName: z.string().trim(),
  yearsOfExperience: optionalYears,
  requiresAdvanceBooking: z.boolean(),
  acceptsChildren: z.boolean(),
  branchIds: z.array(z.guid("أحد الفروع المحددة غير موجود")),
  qualifications: z.string().trim(),
  expertiseAreas: z.string().trim(),
  bio: z.string().trim(),
  /** Add only: rules drafted before the doctor exists. */
  rules: z.array(ruleDraftSchema),
});

const namesNewSpecialty = (v: { specialtyId: string; newSpecialtyName: string }) =>
  v.specialtyId !== NEW_SPECIALTY || v.newSpecialtyName.length > 0;
const newSpecialtyIssue = { message: "أدخل اسم التخصص الجديد.", path: ["newSpecialtyName"] };

export const editDoctorSchema = doctorFormBase.refine(namesNewSpecialty, newSpecialtyIssue);

export const addDoctorSchema = doctorFormBase
  .refine((v) => v.specialtyId !== "", { message: "اختر التخصص.", path: ["specialtyId"] })
  .refine(namesNewSpecialty, newSpecialtyIssue);

export type DoctorFormValues = z.infer<typeof doctorFormBase>;

export const EMPTY_DOCTOR_FORM: DoctorFormValues = {
  fullName: "",
  title: "",
  sex: "",
  specialtyId: "",
  newSpecialtyName: "",
  yearsOfExperience: "",
  requiresAdvanceBooking: true,
  acceptsChildren: false,
  branchIds: [],
  qualifications: "",
  expertiseAreas: "",
  bio: "",
  rules: [],
};

/** The doctor's own profile page. */
export const doctorProfileSchema = z
  .object({
    fullName: z.string().trim().min(1, "أدخل اسمك الكامل."),
    phone: z.string().trim(),
    specialtyId: z.string(),
    newSpecialtyName: z.string().trim(),
    bio: z.string().trim(),
  })
  .refine(namesNewSpecialty, newSpecialtyIssue);
export type DoctorProfileValues = z.infer<typeof doctorProfileSchema>;

/** FormData for updateMyProfileAction (same specialty encoding as the modals). */
export function doctorProfileToFormData(v: DoctorProfileValues): FormData {
  const { specialtyId, newSpecialtyName, ...rest } = v;
  const fd = toFormData(rest);
  const isNew = specialtyId === NEW_SPECIALTY;
  fd.set("specialtyId", isNew ? "" : specialtyId);
  if (isNew) fd.set("newSpecialtyName", newSpecialtyName);
  return fd;
}
