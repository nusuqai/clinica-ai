"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import type { ContentKind, ContentRow } from "@/lib/website/content";
import * as Website from "@/server/services/website";
import { saveContent } from "@/server/services/websiteContent";
import * as Media from "@/server/services/websiteMedia";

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

// ─── Media ─────────────────────────────────────────────────────────────────────

export async function startMediaUploadAction(
  clinicId: string,
  file: { type: string; size: number }
) {
  await requirePlatform();
  return Media.startUpload(clinicId, file);
}

export async function finishMediaUploadAction(clinicId: string, path: string, label: string) {
  await requirePlatform();
  return Media.finishUpload(clinicId, path, label);
}

export async function addMediaLinkAction(clinicId: string, kind: "image" | "video", url: string) {
  await requirePlatform();
  return Media.addMediaLink(clinicId, kind, url);
}

export async function renameMediaAction(clinicId: string, id: string, label: string) {
  await requirePlatform();
  await Media.renameMedia(clinicId, id, label);
}

export async function deleteMediaAction(clinicId: string, id: string) {
  await requirePlatform();
  return Media.deleteMedia(clinicId, id);
}

// ─── Content ───────────────────────────────────────────────────────────────────

export async function saveContentAction(
  clinicId: string,
  kind: ContentKind,
  rows: ContentRow[],
  known: string[]
) {
  await requirePlatform();
  return saveContent(clinicId, kind, rows, known);
}
