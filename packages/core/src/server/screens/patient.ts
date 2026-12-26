import "#server-only";
import { getPatientStats } from "../services/appointments";
import { getPatientHealthProfile } from "../services/health-profile";
import { countPatientRecords } from "../services/treatments";

/** The patient's own profile page. */
export async function ownProfile(clinicId: string, patientId: string) {
  const [stats, recordCount, health] = await Promise.all([
    getPatientStats(patientId, clinicId),
    countPatientRecords(clinicId, patientId),
    // Questions meant for the staff, and their answers, are never sent to the patient.
    getPatientHealthProfile(clinicId, patientId, { audience: "PATIENT" }),
  ]);
  return { stats, recordCount, health: { sections: health.sections, answers: health.answers } };
}
