import "#server-only";
import { ClinicRequestStatus, Prisma, Role } from "@prisma/client";
import type { z } from "zod";
import { prisma } from "../../lib/prisma";
import { throttle } from "../../lib/auth/throttle";
import { sendClinicApprovedInvite, sendClinicCreatedInvite } from "../../lib/email/send-auth-email";
import { sendClinicRejected, sendRequestReceived } from "../../lib/email/send-transactional";
import { paginate, type PageRequest } from "../../lib/pagination";
import { PHONE_EXAMPLE, phoneFromChat } from "../../lib/phone";
import {
  CLINIC_LOGO_MAX_BYTES,
  createClinicLogoUploadUrl,
  isClinicLogoType,
} from "../../lib/storage";
import type {
  clinicPatchSchema,
  logoFileSchema,
  newClinicSchema,
} from "../../lib/validations/platform";
import type { clinicRequestSchema } from "../../lib/validations/public";
import { registerClinicDomain } from "../../lib/vercel/domains";
import { AccountTakenError, createAccount } from "./accounts";
import { ensureClinicAiCredit } from "./aiCredit";
import { seedDefaultClinicRoles } from "./team";
import { err, missing, ok, type Refused, type Result } from "./_result";

/** The platform console's clinics, and the requests for new ones. */

export async function clinicExists(id: string): Promise<boolean> {
  return (await prisma.clinic.count({ where: { id } })) > 0;
}

/** Newest first, searched by name or slug. */
export async function clinicsPage(filters: { query?: string; active?: string }, page: PageRequest) {
  const q = filters.query?.trim();
  const where: Prisma.ClinicWhereInput = {
    ...(q && {
      OR: [{ name: { contains: q, mode: "insensitive" } }, { slug: { contains: q.toLowerCase() } }],
    }),
    ...(filters.active === "active" && { isActive: true }),
    ...(filters.active === "inactive" && { isActive: false }),
  };
  const { items, ...rest } = await paginate(
    page,
    (args) =>
      prisma.clinic.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          logoUrl: true,
          isActive: true,
          kind: true,
          aiCredit: { select: { unitBalance: true, lowUnitsThreshold: true, aiEnabled: true } },
          _count: { select: { members: true, doctors: true } },
        },
        ...args,
      }),
    () => prisma.clinic.count({ where })
  );
  return {
    ...rest,
    items: items.map(({ aiCredit, ...clinic }) => ({
      ...clinic,
      aiCredit: aiCredit && { ...aiCredit, unitBalance: aiCredit.unitBalance.toNumber() },
    })),
  };
}
export type PlatformClinicRow = Awaited<ReturnType<typeof clinicsPage>>["items"][number];

/** Pending first, then newest. */
export function clinicRequestsPage(status: ClinicRequestStatus | undefined, page: PageRequest) {
  const where = { status };
  return paginate(
    page,
    (args) =>
      prisma.clinicRequest.findMany({
        where,
        orderBy: [{ status: "asc" }, { createdAt: "desc" }, { id: "desc" }],
        select: {
          id: true,
          requesterName: true,
          requesterEmail: true,
          requesterPhone: true,
          requestedClinicName: true,
          requestedSlug: true,
          note: true,
          status: true,
          createdClinic: { select: { slug: true } },
        },
        ...args,
      }),
    () => prisma.clinicRequest.count({ where })
  );
}
export type ClinicRequestRow = Awaited<ReturnType<typeof clinicRequestsPage>>["items"][number];

// ─── Requests ─────────────────────────────────────────────────────────────────

const REQUESTS_PER_HOUR = 5;

/** Someone on the main site asks for a clinic. Each one sends an email to an address the
 *  visitor typed, so there is a limit per visitor. */
export async function submitClinicRequest(
  ip: string,
  input: z.output<typeof clinicRequestSchema>
): Promise<Result> {
  if (await throttle(`clinic-request-ip:${ip}`, REQUESTS_PER_HOUR, 60 * 60)) {
    return err("أرسلت طلبات كثيرة. حاول مرة أخرى بعد ساعة.");
  }
  await prisma.clinicRequest.create({
    data: {
      ...input,
      requesterPhone: input.requesterPhone || null,
      requestedSlug: input.requestedSlug || null,
      note: input.note || null,
    },
  });
  // Best effort: the request stands without the email.
  await sendRequestReceived({
    email: input.requesterEmail,
    requesterName: input.requesterName,
    clinicName: input.requestedClinicName,
  }).catch(() => {});
  return ok(undefined);
}

const HANDLED = "تمت معالجة هذا الطلب بالفعل";

export async function rejectClinicRequest(
  id: string,
  reviewerId: string
): Promise<Result | Refused> {
  const request = await prisma.clinicRequest.findUnique({ where: { id } });
  if (!request) return missing("الطلب غير موجود");
  const { count } = await prisma.clinicRequest.updateMany({
    where: { id, status: ClinicRequestStatus.PENDING },
    data: {
      status: ClinicRequestStatus.REJECTED,
      reviewedById: reviewerId,
      reviewedAt: new Date(),
    },
  });
  if (count === 0) return err(HANDLED);
  await sendClinicRejected({
    email: request.requesterEmail,
    requesterName: request.requesterName,
    clinicName: request.requestedClinicName,
  }).catch(() => {});
  return ok(undefined);
}

// ─── Slugs ────────────────────────────────────────────────────────────────────

// Labels that must never become a clinic host, because they are (or may become)
// part of the platform's own surface on the root domain.
const RESERVED_SUBDOMAINS = new Set([
  "www",
  "api",
  "app",
  "admin",
  "auth",
  "platform",
  "clinic",
  "clinics",
  "mail",
  "email",
  "smtp",
  "static",
  "assets",
  "cdn",
  "docs",
  "blog",
  "status",
  "support",
  "help",
  "staging",
  "dev",
  "test",
]);

/**
 * A clinic's slug IS its subdomain ({slug}.{ROOT_DOMAIN}), so it must be a valid
 * DNS label: lowercase a-z, digits and hyphens, max 63 chars, no leading or
 * trailing hyphen.
 *
 * This is why non-ASCII is stripped rather than kept: clinic names here are
 * usually Arabic, and an Arabic label cannot be used as a hostname without
 * punycode. Accented Latin is folded ("Clínica" → "clinica"); a name with no
 * usable ASCII at all yields "" and the caller falls back to "clinic", which
 * freeSlug then numbers. A platform admin can always set a nicer slug by hand.
 */
function slugify(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // drop the marks NFKD just split off
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  // Re-trim after truncating so we can't end on a hyphen.
  return cleaned.slice(0, 63).replace(/-+$/g, "");
}

/** A reserved label counts as taken, so it can't shadow the platform's own host. */
async function slugTaken(slug: string): Promise<boolean> {
  return RESERVED_SUBDOMAINS.has(slug) || (await prisma.clinic.count({ where: { slug } })) > 0;
}

async function freeSlug(name: string): Promise<string> {
  const root = slugify(name) || "clinic";
  let slug = root;
  // The number must fit in the 63 characters too.
  for (let n = 2; await slugTaken(slug); n++) slug = `${root.slice(0, 58)}-${n}`;
  return slug;
}

// ─── Clinics ──────────────────────────────────────────────────────────────────

const SLUG_TAKEN = "هذا المعرّف مستخدم بالفعل، اختر معرّفاً آخر.";

export interface CreatedClinic {
  clinicId: string;
  slug: string;
  emailSent: boolean;
  domainReady: boolean;
}

/**
 * Creates a clinic and its managing admin. With `requestId` this is how a request is
 * approved: the reviewer may have corrected what the requester typed, and the request is
 * marked approved together with the clinic, or not at all.
 */
export async function createClinic(
  reviewerId: string,
  { requestId, ...input }: z.output<typeof newClinicSchema>
): Promise<Result<CreatedClinic> | Refused> {
  if (requestId) {
    const request = await prisma.clinicRequest.findUnique({
      where: { id: requestId },
      select: { status: true },
    });
    if (!request) return missing("الطلب غير موجود");
    if (request.status !== ClinicRequestStatus.PENDING) return err(HANDLED);
  }
  // Saved the way every lookup writes it (201…).
  const phone = input.adminPhone ? phoneFromChat(input.adminPhone) : null;
  if (input.adminPhone && !phone) return err(`رقم الهاتف غير صالح، مثال: ${PHONE_EXAMPLE}`);
  // A slug typed by hand is used as typed or refused: renaming it to "x-2" would hand the
  // clinic an address nobody chose.
  if (input.slug && (await slugTaken(input.slug))) return err(SLUG_TAKEN);
  const slug = input.slug || (await freeSlug(input.name));

  let created: { clinicId: string; adminId: string } | null;
  try {
    created = await prisma.$transaction(async (tx) => {
      const { id: clinicId } = await tx.clinic.create({
        data: {
          name: input.name,
          slug,
          logoUrl: input.logoUrl || null,
          primaryColor: input.primaryColor || null,
          accentColor: input.accentColor || null,
          kind: input.kind,
          // Every clinic must have at least one branch.
          branches: { create: { name: "الفرع الرئيسي", isMain: true } },
        },
        select: { id: true },
      });
      // A new account even if they already manage another clinic: each has its own.
      const adminId = await createAccount(tx, {
        clinicId,
        fullName: input.adminName,
        email: input.adminEmail,
        phone,
        role: Role.ADMIN,
      });
      if (requestId) {
        // Two admins approving at once can't both win: the loser rolls back.
        const { count } = await tx.clinicRequest.updateMany({
          where: { id: requestId, status: ClinicRequestStatus.PENDING },
          data: {
            status: ClinicRequestStatus.APPROVED,
            reviewedById: reviewerId,
            reviewedAt: new Date(),
            createdClinicId: clinicId,
          },
        });
        if (count === 0) throw new AlreadyHandledError();
      }
      return { clinicId, adminId };
    });
  } catch (e) {
    if (e instanceof AlreadyHandledError) return err(HANDLED);
    if (e instanceof AccountTakenError) return err(e.message);
    // Someone took the slug since it was checked.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return err(SLUG_TAKEN);
    }
    throw e;
  }

  const { clinicId, adminId } = created;
  await ensureClinicAiCredit(clinicId);
  await seedDefaultClinicRoles(clinicId);
  const domainReady = await provisionDomain(slug);

  // Best effort. A requester gets the "your request was approved" wording.
  const sendInvite = requestId ? sendClinicApprovedInvite : sendClinicCreatedInvite;
  const invite = await sendInvite({
    userId: adminId,
    email: input.adminEmail,
    name: input.adminName,
    clinicName: input.name,
    // On the clinic's own host, but only once its domain is live; until then the root
    // domain is the one sure to resolve.
    clinicSlug: domainReady ? slug : null,
  }).catch((e) => {
    console.error("Failed to invite the clinic admin:", e);
    return { ok: false };
  });
  return ok({ clinicId, slug, emailSent: invite.ok, domainReady });
}

class AlreadyHandledError extends Error {}

/**
 * Attaches the new clinic's subdomain to the Vercel project, which is what makes Vercel
 * serve the host and issue its certificate.
 *
 * Best effort, like the invite: the clinic already exists, and an outage there must not
 * undo it. `scripts/backfill-clinic-domains.mjs` picks up any clinic whose domain is
 * missing, and is safe to run again.
 */
async function provisionDomain(slug: string): Promise<boolean> {
  const result = await registerClinicDomain(slug);
  if (!result.ok) {
    console.error(`[vercel] could not register ${result.domain}: ${result.error}`);
    return false;
  }
  if (result.status === "registered" && !result.verified) {
    // DNS should already resolve via the wildcard, so this means the wildcard
    // record is missing or hasn't propagated — the cert won't issue until it does.
    console.warn(`[vercel] ${result.domain} attached but not yet verified (check DNS)`);
  }
  return true;
}

/** A field left out stays as it is; an empty one is cleared. */
export async function updateClinic(
  id: string,
  { name, isActive, ...rest }: z.output<typeof clinicPatchSchema>
): Promise<void> {
  const cleared = Object.fromEntries(
    Object.entries(rest).map(([field, value]) => [field, value === "" ? null : value])
  );
  await prisma.clinic.update({ where: { id }, data: { name, isActive, ...cleared } });
}

/** A slot the browser uploads a logo to. Its public address is saved with the form. */
export async function startLogoUpload({ clinicId, ...file }: z.output<typeof logoFileSchema>) {
  if (file.size > CLINIC_LOGO_MAX_BYTES) return err("حجم الشعار كبير، الحد الأقصى 2 ميجابايت.");
  if (!isClinicLogoType(file.mimeType)) {
    return err("نوع الملف غير مدعوم. استخدم PNG أو JPG أو WEBP أو SVG أو ICO.");
  }
  return ok(await createClinicLogoUploadUrl({ scope: clinicId ?? "new", ...file }));
}
