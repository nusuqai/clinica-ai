"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import * as Website from "@/server/services/website";

async function requirePlatform() {
  const user = await getCurrentUser();
  if (!user?.profile.isPlatformAdmin) throw new Error("غير مصرح");
  return user;
}

const refresh = () => revalidatePath("/platform/website", "layout");

export async function createWebsiteAction(clinicId: string, startFrom: string) {
  await requirePlatform();
  const result = await Website.createWebsite(clinicId, startFrom);
  refresh();
  return result;
}

/** Called while someone types, so it does not redraw the page. */
export async function saveWebsiteDraftAction(clinicId: string, design: unknown, revision: number) {
  await requirePlatform();
  return Website.saveDraft(clinicId, design, revision);
}

export async function publishWebsiteAction(clinicId: string, revision: number) {
  const user = await requirePlatform();
  return Website.publishWebsite(clinicId, revision, user.id);
}

export async function unpublishWebsiteAction(clinicId: string) {
  await requirePlatform();
  await Website.unpublishWebsite(clinicId);
}

export async function websiteVersionsAction(clinicId: string) {
  await requirePlatform();
  return Website.listVersions(clinicId);
}

export async function restoreWebsiteVersionAction(clinicId: string, versionId: string) {
  await requirePlatform();
  return Website.restoreVersion(clinicId, versionId);
}

export async function renewWebsitePreviewAction(clinicId: string) {
  await requirePlatform();
  return Website.renewPreviewKey(clinicId);
}
