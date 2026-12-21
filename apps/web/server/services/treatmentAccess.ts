import "server-only";
import * as Access from "@clinica/core/server/services/treatmentAccess";
import { getClinicContext } from "@/lib/auth";

// The access rules live in core; here they run against the current request.

export async function authorizePatientHistory(patientId: string) {
  return Access.authorizePatientHistory(await getClinicContext(), patientId);
}
