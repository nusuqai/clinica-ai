import "server-only";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { lText, type LText } from "@/lib/site/schema";
import { isClinicAssetUrl } from "@/lib/supabase/storage";
import { err, ok, type Result } from "./_result";

// What a clinic's website shows that the clinic's own records do not hold:
// frequently asked questions, patient reviews, and the pictures of doctors and
// services. Entered by the platform team for now.

const asText = (value: Prisma.JsonValue | null): LText => lText.safeParse(value ?? {}).data ?? {};
const json = (text: LText) => text as Prisma.InputJsonValue;
const hasAny = (text: LText) => !!(text.ar?.trim() || text.en?.trim());

// ─── FAQs ─────────────────────────────────────────────────────────────────────

export interface FaqItem {
  id: string;
  question: LText;
  answer: LText;
  isActive: boolean;
  sortOrder: number;
}

export async function listFaqs(clinicId: string): Promise<FaqItem[]> {
  const rows = await prisma.clinicFaq.findMany({
    where: { clinicId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((r) => ({
    id: r.id,
    question: asText(r.question),
    answer: asText(r.answer),
    isActive: r.isActive,
    sortOrder: r.sortOrder,
  }));
}

const faqInput = z.object({
  id: z.string().uuid().optional(),
  question: lText,
  answer: lText,
  isActive: z.boolean().default(true),
});

export async function saveFaq(clinicId: string, input: unknown): Promise<Result<FaqItem[]>> {
  const parsed = faqInput.safeParse(input);
  if (!parsed.success) return err("بيانات السؤال غير صالحة.");
  const { id, question, answer, isActive } = parsed.data;
  if (!hasAny(question) || !hasAny(answer)) return err("اكتب السؤال وإجابته.");
  const data = { question: json(question), answer: json(answer), isActive };
  if (id) {
    const updated = await prisma.clinicFaq.updateMany({ where: { id, clinicId }, data });
    if (updated.count === 0) return err("هذا السؤال غير موجود.");
  } else {
    const last = await prisma.clinicFaq.aggregate({
      where: { clinicId },
      _max: { sortOrder: true },
    });
    await prisma.clinicFaq.create({
      data: { clinicId, ...data, sortOrder: (last._max.sortOrder ?? 0) + 1 },
    });
  }
  return ok(await listFaqs(clinicId));
}

export async function deleteFaq(clinicId: string, id: string): Promise<Result<FaqItem[]>> {
  await prisma.clinicFaq.deleteMany({ where: { id, clinicId } });
  return ok(await listFaqs(clinicId));
}

/** Saves a new order: `ids` from first to last. Ids of other clinics are ignored. */
export async function reorderFaqs(clinicId: string, ids: string[]): Promise<Result<FaqItem[]>> {
  await prisma.$transaction(
    ids.map((id, i) =>
      prisma.clinicFaq.updateMany({ where: { id, clinicId }, data: { sortOrder: i + 1 } })
    )
  );
  return ok(await listFaqs(clinicId));
}

// ─── Testimonials ─────────────────────────────────────────────────────────────

export interface TestimonialItem {
  id: string;
  authorName: string;
  authorNote: LText;
  quote: LText;
  isActive: boolean;
  sortOrder: number;
}

export async function listTestimonials(clinicId: string): Promise<TestimonialItem[]> {
  const rows = await prisma.clinicTestimonial.findMany({
    where: { clinicId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((r) => ({
    id: r.id,
    authorName: r.authorName,
    authorNote: asText(r.authorNote),
    quote: asText(r.quote),
    isActive: r.isActive,
    sortOrder: r.sortOrder,
  }));
}

const testimonialInput = z.object({
  id: z.string().uuid().optional(),
  authorName: z.string().trim().min(1).max(80),
  authorNote: lText,
  quote: lText,
  isActive: z.boolean().default(true),
});

export async function saveTestimonial(
  clinicId: string,
  input: unknown
): Promise<Result<TestimonialItem[]>> {
  const parsed = testimonialInput.safeParse(input);
  if (!parsed.success) return err("اكتب اسم صاحب الرأي ونص رأيه.");
  const { id, authorName, authorNote, quote, isActive } = parsed.data;
  if (!hasAny(quote)) return err("اكتب نص الرأي.");
  const data = { authorName, authorNote: json(authorNote), quote: json(quote), isActive };
  if (id) {
    const updated = await prisma.clinicTestimonial.updateMany({ where: { id, clinicId }, data });
    if (updated.count === 0) return err("هذا الرأي غير موجود.");
  } else {
    const last = await prisma.clinicTestimonial.aggregate({
      where: { clinicId },
      _max: { sortOrder: true },
    });
    await prisma.clinicTestimonial.create({
      data: { clinicId, ...data, sortOrder: (last._max.sortOrder ?? 0) + 1 },
    });
  }
  return ok(await listTestimonials(clinicId));
}

export async function deleteTestimonial(
  clinicId: string,
  id: string
): Promise<Result<TestimonialItem[]>> {
  await prisma.clinicTestimonial.deleteMany({ where: { id, clinicId } });
  return ok(await listTestimonials(clinicId));
}

// ─── Pictures of doctors and services ─────────────────────────────────────────

export interface PictureItem {
  id: string;
  name: string;
  /** Specialty or category, to tell items apart. */
  note: string;
  imageUrl: string | null;
}

export async function listDoctorPictures(clinicId: string): Promise<PictureItem[]> {
  const rows = await prisma.doctor.findMany({
    where: { clinicId, isActive: true },
    orderBy: { fullName: "asc" },
    select: { id: true, fullName: true, photoUrl: true, specialty: { select: { name: true } } },
  });
  return rows.map((d) => ({
    id: d.id,
    name: d.fullName,
    note: d.specialty?.name ?? "",
    imageUrl: d.photoUrl,
  }));
}

export async function listServicePictures(clinicId: string): Promise<PictureItem[]> {
  const rows = await prisma.service.findMany({
    where: { clinicId, isActive: true },
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    select: { id: true, name: true, imageUrl: true, category: { select: { name: true } } },
  });
  return rows.map((s) => ({
    id: s.id,
    name: s.name,
    note: s.category?.name ?? "",
    imageUrl: s.imageUrl,
  }));
}

/** Only images uploaded to our own public bucket are accepted (or none). */
const cleanUrl = (url: string | null): string | null | undefined =>
  url === null ? null : isClinicAssetUrl(url) ? url : undefined;

export async function setDoctorPhoto(
  clinicId: string,
  doctorId: string,
  url: string | null
): Promise<Result<PictureItem[]>> {
  const photoUrl = cleanUrl(url);
  if (photoUrl === undefined) return err("ارفع الصورة من هنا أولاً.");
  const updated = await prisma.doctor.updateMany({
    where: { id: doctorId, clinicId },
    data: { photoUrl },
  });
  if (updated.count === 0) return err("هذا الطبيب غير موجود.");
  return ok(await listDoctorPictures(clinicId));
}

export async function setServiceImage(
  clinicId: string,
  serviceId: string,
  url: string | null
): Promise<Result<PictureItem[]>> {
  const imageUrl = cleanUrl(url);
  if (imageUrl === undefined) return err("ارفع الصورة من هنا أولاً.");
  const updated = await prisma.service.updateMany({
    where: { id: serviceId, clinicId },
    data: { imageUrl },
  });
  if (updated.count === 0) return err("هذه الخدمة غير موجودة.");
  return ok(await listServicePictures(clinicId));
}

/** Keeps a record of an uploaded image, so the clinic's media can be listed later. */
export async function recordSiteMedia(
  clinicId: string,
  media: { path: string; url: string; width?: number; height?: number }
): Promise<void> {
  if (!isClinicAssetUrl(media.url) || !media.path.startsWith(`site/${clinicId}/`)) return;
  await prisma.siteMedia.create({
    data: {
      clinicId,
      path: media.path,
      url: media.url,
      width: media.width ?? null,
      height: media.height ?? null,
    },
  });
}
