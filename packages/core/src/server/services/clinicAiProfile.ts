import "#server-only";
import { prisma } from "../../lib/prisma";

/**
 * A clinic's own instructions for its AI assistant (model ClinicAiProfile):
 * free text written by the platform team and injected into the patient-facing
 * system prompt after the platform's general rules (agent/prompts.ts).
 */
export interface ClinicAiProfileFields {
  about: string;
  rules: string;
  restrictions: string;
  workflow: string;
  specialCases: string;
}

export const EMPTY_AI_PROFILE: ClinicAiProfileFields = {
  about: "",
  rules: "",
  restrictions: "",
  workflow: "",
  specialCases: "",
};

/** The clinic's AI instructions, or all-empty fields when none are saved yet. */
export async function getClinicAiProfile(clinicId: string): Promise<ClinicAiProfileFields> {
  const row = await prisma.clinicAiProfile.findUnique({
    where: { clinicId },
    select: { about: true, rules: true, restrictions: true, workflow: true, specialCases: true },
  });
  return row ?? EMPTY_AI_PROFILE;
}

/** Saves all five fields at once (trimmed); creates the row on first save. */
export async function saveClinicAiProfile(
  clinicId: string,
  fields: ClinicAiProfileFields
): Promise<void> {
  const data = {
    about: fields.about.trim(),
    rules: fields.rules.trim(),
    restrictions: fields.restrictions.trim(),
    workflow: fields.workflow.trim(),
    specialCases: fields.specialCases.trim(),
  };
  await prisma.clinicAiProfile.upsert({
    where: { clinicId },
    create: { clinicId, ...data },
    update: data,
  });
}
