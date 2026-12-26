"use server";

import { api, route, type ApiResult } from "@/lib/api";
import { revalidatePlatform } from "@/lib/platform/revalidate";
import type { QuestionInput, SectionInput } from "@clinica/core/lib/health-profile";

// The health questions a clinic asks its patients: apps/api/src/modules/platform.

type Saved<T> = { error: string } | { success: true; data: T };
type Archived = { archived: boolean };

function saved<T>(res: ApiResult<T>): Saved<T> {
  if (!res.ok) return { error: res.error };
  revalidatePlatform();
  return { success: true, data: res.data };
}

const sections = (clinicId: string) => route`platform/clinics/${clinicId}/health-form/sections`;
const section = (clinicId: string, id: string) => sections(clinicId) + route`/${id}`;
const questions = (clinicId: string) => route`platform/clinics/${clinicId}/health-form/questions`;
const question = (clinicId: string, id: string) => questions(clinicId) + route`/${id}`;

export async function createHealthSectionAction(clinicId: string, input: SectionInput) {
  return saved(await api.post<{ id: string }>(sections(clinicId), input));
}

export async function updateHealthSectionAction(clinicId: string, id: string, input: SectionInput) {
  return saved(await api.put(section(clinicId, id), input));
}

export async function removeHealthSectionAction(clinicId: string, id: string) {
  return saved(await api.delete<Archived>(section(clinicId, id)));
}

export async function restoreHealthSectionAction(clinicId: string, id: string) {
  return saved(await api.post(`${section(clinicId, id)}/restore`));
}

export async function moveHealthSectionAction(clinicId: string, id: string, dir: "up" | "down") {
  return saved(await api.post(`${section(clinicId, id)}/move`, { dir }));
}

export async function createHealthQuestionAction(clinicId: string, input: QuestionInput) {
  return saved(await api.post<{ id: string }>(questions(clinicId), input));
}

export async function updateHealthQuestionAction(
  clinicId: string,
  id: string,
  input: QuestionInput
) {
  return saved(await api.put(question(clinicId, id), input));
}

export async function removeHealthQuestionAction(clinicId: string, id: string) {
  return saved(await api.delete<Archived>(question(clinicId, id)));
}

export async function restoreHealthQuestionAction(clinicId: string, id: string) {
  return saved(await api.post(`${question(clinicId, id)}/restore`));
}

export async function moveHealthQuestionAction(clinicId: string, id: string, dir: "up" | "down") {
  return saved(await api.post(`${question(clinicId, id)}/move`, { dir }));
}
