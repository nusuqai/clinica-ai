import "#server-only";
import { prisma } from "../../lib/prisma";
import { Prisma, type KnowledgeDoc } from "@prisma/client";
import type { KnowledgeDocValues } from "../../lib/validations/platform";
import { err, missing, ok, type Refused, type Result } from "./_result";
import { mapPage, paginate, type PageRequest, type Paginated } from "../../lib/pagination";

/** One row in the knowledge catalog (no heavy `content` field). */
export interface KnowledgeDocMeta {
  slug: string;
  title: string;
  summary: string;
}

/** Full knowledge document, including its markdown body. */
export interface KnowledgeDocFull extends KnowledgeDocMeta {
  content: string;
}

/**
 * Catalog of active knowledge docs for a clinic — metadata only, so it stays
 * cheap to hand to the model. Backs the `list_knowledge` tool.
 */
export async function listKnowledgeDocs(clinicId: string): Promise<KnowledgeDocMeta[]> {
  return prisma.knowledgeDoc.findMany({
    where: { clinicId, isActive: true },
    orderBy: { title: "asc" },
    select: { slug: true, title: true, summary: true },
  });
}

/**
 * Full content of one active knowledge doc by slug. Returns null when the slug
 * doesn't exist (or is inactive) for this clinic. Backs the `get_knowledge` tool.
 */
export async function getKnowledgeDoc(
  clinicId: string,
  slug: string
): Promise<KnowledgeDocFull | null> {
  return prisma.knowledgeDoc.findFirst({
    where: { clinicId, slug, isActive: true },
    select: { slug: true, title: true, summary: true, content: true },
  });
}

// ─── Admin CRUD ────────────────────────────────────────────────────────────────
// The two functions above back the agent tools and hard-filter to active docs.
// The functions below back the admin UI, so they include inactive docs and the
// full row (id, flags, timestamps).

/** A doc as the clinic's own page lists it. */
export interface KnowledgeDocItem {
  id: string;
  title: string;
  summary: string;
  isActive: boolean;
  updatedAt: string;
}

/** One page of a clinic's knowledge docs matching title/summary search and state, in the DB. */
export async function listKnowledgeDocsPage(
  clinicId: string,
  filters: { query?: string; status?: string },
  req: PageRequest
): Promise<Paginated<KnowledgeDocItem>> {
  const q = filters.query?.trim();
  const where: Prisma.KnowledgeDocWhereInput = {
    clinicId,
    ...(q && {
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { summary: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(filters.status === "active" && { isActive: true }),
    ...(filters.status === "inactive" && { isActive: false }),
  };
  const page = await paginate(
    req,
    (args) =>
      prisma.knowledgeDoc.findMany({
        where,
        select: { id: true, title: true, summary: true, isActive: true, updatedAt: true },
        orderBy: [{ isActive: "desc" }, { updatedAt: "desc" }, { id: "desc" }],
        ...args,
      }),
    () => prisma.knowledgeDoc.count({ where })
  );
  return mapPage(page, (d) => ({ ...d, updatedAt: d.updatedAt.toISOString() }));
}

/** One doc by id, scoped to the clinic (ownership). Null if not found here. */
export async function getKnowledgeDocById(
  clinicId: string,
  id: string
): Promise<KnowledgeDoc | null> {
  return prisma.knowledgeDoc.findFirst({ where: { id, clinicId } });
}

/** Normalize a raw slug into a stable handle (lowercase, dashed, url-safe). */
function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** The document's columns; null when nothing of the slug is left. */
function docFields(input: KnowledgeDocValues) {
  const slug = normalizeSlug(input.slug);
  return slug ? { ...input, slug, content: input.content.trim() } : null;
}
const NO_SLUG = "المعرّف (slug) مطلوب ويجب أن يحتوي على أحرف إنجليزية أو أرقام.";
const NO_DOC = "المستند غير موجود";

/** Runs a write, and turns "this slug exists" into a message. */
async function uniqueSlug<T>(write: () => Promise<T>): Promise<Result<T>> {
  try {
    return ok(await write());
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return err("يوجد مستند آخر بنفس المعرّف (slug) في هذه العيادة.");
    }
    throw e;
  }
}

export async function createKnowledgeDoc(
  clinicId: string,
  input: KnowledgeDocValues
): Promise<Result<{ id: string }>> {
  const data = docFields(input);
  if (!data) return err(NO_SLUG);
  return uniqueSlug(() =>
    prisma.knowledgeDoc.create({ data: { clinicId, ...data }, select: { id: true } })
  );
}

export async function updateKnowledgeDoc(
  clinicId: string,
  id: string,
  input: KnowledgeDocValues
): Promise<Result | Refused> {
  const data = docFields(input);
  if (!data) return err(NO_SLUG);
  const saved = await uniqueSlug(() =>
    prisma.knowledgeDoc.updateMany({ where: { id, clinicId }, data })
  );
  if (!saved.ok) return saved;
  return saved.data.count ? ok(undefined) : missing(NO_DOC);
}

export async function setKnowledgeDocActive(
  clinicId: string,
  id: string,
  isActive: boolean
): Promise<Result | Refused> {
  const { count } = await prisma.knowledgeDoc.updateMany({
    where: { id, clinicId },
    data: { isActive },
  });
  return count ? ok(undefined) : missing(NO_DOC);
}

export async function deleteKnowledgeDoc(clinicId: string, id: string): Promise<Result | Refused> {
  const { count } = await prisma.knowledgeDoc.deleteMany({ where: { id, clinicId } });
  return count ? ok(undefined) : missing(NO_DOC);
}
