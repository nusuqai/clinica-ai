import "server-only";
import { revalidateTag } from "next/cache";
import { Prisma, type ReviewSource } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CONTENT, type ContentKind, type ContentRow } from "@/lib/website/content";
import { IMAGES_MAX, type RecordField } from "@/lib/website/records";
import { slugify } from "@/lib/website/slug";
import { err, ok, type Result } from "./_result";
import { addRedirect, refreshLiveWebsite } from "./website";
import { siteDataTag } from "./websiteData";

/** The public records only the website needs: loading them, and saving one screen at a time. */

export type WebsiteContent = Record<ContentKind, ContentRow[]>;

const IN_ORDER = [{ sortOrder: "asc" as const }, { createdAt: "desc" as const }];

export async function loadContent(clinicId: string): Promise<WebsiteContent> {
  const where = { clinicId };
  const [
    clinic,
    branches,
    doctors,
    services,
    specialties,
    categories,
    reviews,
    ratings,
    cases,
    faqs,
  ] = await Promise.all([
    prisma.clinic.findUniqueOrThrow({
      where: { id: clinicId },
      select: { id: true, name: true, tagline: true, email: true },
    }),
    prisma.branch.findMany({
      where: { ...where, isActive: true },
      orderBy: [{ isMain: "desc" }, { createdAt: "asc" }],
      select: { id: true, name: true, imageUrls: true },
    }),
    prisma.doctor.findMany({
      where: { ...where, isActive: true },
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true, photoUrl: true, slug: true },
    }),
    prisma.service.findMany({
      where: { ...where, isActive: true },
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, imageUrl: true, details: true, slug: true },
    }),
    prisma.specialty.findMany({
      where,
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        imageUrl: true,
        icon: true,
        description: true,
        concerns: true,
      },
    }),
    prisma.category.findMany({
      where,
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, specialtyId: true },
    }),
    prisma.clinicReview.findMany({
      where,
      orderBy: IN_ORDER,
      select: {
        id: true,
        author: true,
        text: true,
        rating: true,
        source: true,
        url: true,
        photoUrl: true,
        serviceId: true,
        doctorId: true,
      },
    }),
    prisma.clinicRating.findMany({
      where,
      orderBy: { count: "desc" },
      select: { id: true, source: true, average: true, count: true, url: true },
    }),
    prisma.clinicCase.findMany({
      where,
      orderBy: IN_ORDER,
      select: {
        id: true,
        title: true,
        note: true,
        beforeUrl: true,
        afterUrl: true,
        serviceId: true,
        doctorId: true,
      },
    }),
    prisma.clinicFaq.findMany({
      where,
      orderBy: IN_ORDER,
      select: { id: true, question: true, answer: true, serviceId: true },
    }),
  ]);
  return {
    clinic: [clinic],
    branches,
    doctors: doctors.map(({ fullName, ...d }) => ({ ...d, name: fullName })),
    services,
    specialties: specialties.map((s) => ({
      ...s,
      icon: s.icon ?? "stethoscope",
      concerns: s.concerns.join("\n"),
    })),
    categories,
    reviews,
    ratings: ratings.map((r) => ({ ...r, average: Number(r.average) })),
    cases,
    faqs,
  };
}

class ContentError extends Error {}

/** One value as its screen describes it. Throws a sentence the person can act on. */
function check(field: RecordField, value: unknown, where: string): unknown {
  const wrong = (why: string) => new ContentError(`${where}: ${why}`);
  switch (field.kind) {
    case "plain": {
      const text = typeof value === "string" ? value.trim() : "";
      if (text.length > 8000) throw wrong(`«${field.label}» طويل جدًا.`);
      if (!text) {
        if (field.optional) return null;
        throw wrong(`اكتب «${field.label}».`);
      }
      if (field.url && !/^https?:\/\/\S+$/i.test(text))
        throw wrong(`«${field.label}» يجب أن يبدأ بـ https://`);
      return text;
    }
    case "number":
      if (typeof value !== "number" || value < field.min || value > field.max)
        throw wrong(`«${field.label}» من ${field.min} إلى ${field.max}.`);
      return value;
    case "select":
      if (!field.options.some((o) => o.value === value)) throw wrong(`اختر «${field.label}».`);
      return value;
    case "image":
      if (!value) {
        if (field.required) throw wrong(`أضف صورة «${field.label}».`);
        return null;
      }
      if (typeof value !== "string" || !/^(https?:\/\/|\/(?!\/))\S+$/i.test(value))
        throw wrong(`صورة «${field.label}» غير صالحة.`);
      return value;
    case "images": {
      const list = Array.isArray(value) ? value : [];
      const max = field.max ?? IMAGES_MAX;
      if (list.length > max) throw wrong(`«${field.label}» حتى ${max} صورة.`);
      for (const url of list)
        if (typeof url !== "string" || !/^(https?:\/\/|\/(?!\/))\S+$/i.test(url))
          throw wrong(`صورة في «${field.label}» غير صالحة.`);
      return [...new Set(list as string[])];
    }
    case "ref":
      return typeof value === "string" && value ? value : null;
    default:
      return value;
  }
}

/**
 * Saves one screen. `known` are the rows that were on it when it opened: of
 * the website's own lists, only a row that was seen and then removed is deleted.
 */
export async function saveContent(
  clinicId: string,
  kind: ContentKind,
  rows: ContentRow[],
  known: string[]
): Promise<Result<void>> {
  const schema = CONTENT[kind];
  if (!schema || !Array.isArray(rows) || !Array.isArray(known) || rows.length > 2000)
    return err("بيانات غير صالحة.");
  if (kind === "clinic" && rows.length !== 1) return err("بيانات غير صالحة.");
  try {
    const clean = rows.map((row, i) => {
      const where = schema.owned ? `${schema.noun} ${i + 1}` : String(row.name ?? schema.noun);
      const values = Object.fromEntries(
        schema.fields.map((f) => [f.key, check(f, row[f.key], where)])
      );
      return { id: String(row.id), where, values };
    });
    await prisma.$transaction((tx) => save(tx, clinicId, kind, clean, known), { timeout: 30_000 });
  } catch (e) {
    if (e instanceof ContentError) return err(e.message);
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return err(kind === "ratings" ? "اكتب كل منصة مرة واحدة." : "قيمة مكررة.");
    throw e;
  }
  revalidateTag(siteDataTag(clinicId));
  refreshLiveWebsite(clinicId);
  return ok(undefined);
}

type CleanRow = { id: string; where: string; values: Record<string, unknown> };

async function save(
  tx: Prisma.TransactionClient,
  clinicId: string,
  kind: ContentKind,
  rows: CleanRow[],
  known: string[]
) {
  const mine = { clinicId };

  // A link may only point at this clinic's own records.
  const pick = { where: mine, select: { id: true } };
  const services = await tx.service.findMany(pick);
  const doctors = await tx.doctor.findMany(pick);
  const specialties = await tx.specialty.findMany(pick);
  const own = {
    serviceId: new Set(services.map((x) => x.id)),
    doctorId: new Set(doctors.map((x) => x.id)),
    specialtyId: new Set(specialties.map((x) => x.id)),
  };
  for (const { values } of rows)
    for (const [key, ids] of Object.entries(own))
      if (values[key] && !ids.has(values[key] as string)) values[key] = null;

  switch (kind) {
    case "clinic":
      await tx.clinic.update({ where: { id: clinicId }, data: rows[0].values });
      return;
    case "branches":
      for (const { id, values } of rows)
        await tx.branch.updateMany({ where: { id, ...mine }, data: values });
      return;
    case "doctors":
    case "services":
      return savePages(tx, clinicId, kind, rows);
    case "specialties":
      for (const { id, values } of rows)
        await tx.specialty.updateMany({
          where: { id, ...mine },
          data: {
            ...values,
            concerns: String(values.concerns ?? "")
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean),
          },
        });
      return;
    case "categories":
      for (const { id, values } of rows)
        await tx.category.updateMany({ where: { id, ...mine }, data: values });
      return;
  }

  // The lists that belong to the website: what left the screen is deleted.
  const table = {
    reviews: tx.clinicReview,
    ratings: tx.clinicRating,
    cases: tx.clinicCase,
    faqs: tx.clinicFaq,
  }[kind] as unknown as {
    deleteMany(args: object): Promise<unknown>;
    updateMany(args: object): Promise<{ count: number }>;
    create(args: object): Promise<unknown>;
  };
  const kept = new Set(rows.map((r) => r.id));
  await table.deleteMany({ where: { ...mine, id: { in: known.filter((id) => !kept.has(id)) } } });
  for (const [sortOrder, { id, values }] of rows.entries()) {
    const data = {
      ...values,
      ...(kind === "cases" && { note: values.note ?? "" }),
      ...(values.source ? { source: values.source as ReviewSource } : {}),
      ...(kind !== "ratings" && { sortOrder }),
    };
    if (known.includes(id)) await table.updateMany({ where: { id, ...mine }, data });
    else await table.create({ data: { ...data, ...mine } });
  }
}

/** Doctors and services have a page each, so a new address leaves a redirect behind. */
async function savePages(
  tx: Prisma.TransactionClient,
  clinicId: string,
  kind: "doctors" | "services",
  rows: CleanRow[]
) {
  const table = (kind === "doctors" ? tx.doctor : tx.service) as unknown as {
    findMany(args: object): Promise<{ id: string; slug: string | null }[]>;
    updateMany(args: object): Promise<unknown>;
  };
  const before = new Map(
    (await table.findMany({ where: { clinicId }, select: { id: true, slug: true } })).map((r) => [
      r.id,
      r.slug,
    ])
  );
  const website = await tx.website.findUnique({ where: { clinicId }, select: { id: true } });
  const taken = new Map([...before].flatMap(([id, slug]) => (slug ? [[slug, id]] : [])));
  for (const { id, where, values } of rows) {
    if (!before.has(id)) continue;
    const old = before.get(id);
    const slug = slugify(values.slug as string);
    if (!slug) throw new ContentError(`${where}: اكتب عنوان الصفحة بحروف أو أرقام.`);
    const holder = taken.get(slug);
    if (holder && holder !== id) throw new ContentError(`${where}: عنوان الصفحة مستخدم لغيره.`);
    await table.updateMany({ where: { id, clinicId }, data: { ...values, slug } });
    if (old === slug) continue;
    if (old) taken.delete(old);
    taken.set(slug, id);
    if (old && website) await addRedirect(tx, website.id, `/${kind}/${old}`, `/${kind}/${slug}`);
  }
}
