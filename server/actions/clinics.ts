"use server";

import { revalidatePath } from "next/cache";
import { revalidatePlatform } from "@/lib/platform/revalidate";
import { ClinicKind, ClinicRequestStatus, Role, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { findAuthUserIdByEmail } from "@/lib/supabase/auth-users";
import { paginate, pageRequest } from "@/lib/pagination";
import { ensureClinicAiCredit } from "@/server/services/aiCredit";
import { createMemberWithPassword, seedDefaultClinicRoles } from "@/server/services/team";
import { setClinicKind } from "@/server/services/clinic-kind";
import { saveClinicAiProfile } from "@/server/services/clinicAiProfile";
import { clinicAiProfileSchema, createClinicMemberSchema } from "@/lib/validations/platform";
import { registerClinicDomain } from "@/lib/vercel/domains";
import { createClinicLogoUploadUrl, CLINIC_LOGO_MAX_BYTES } from "@/lib/supabase/storage";
import { sendClinicApprovedInvite, sendClinicCreatedInvite } from "@/lib/email/send-auth-email";
import { sendRequestReceived, sendClinicRejected } from "@/lib/email/send-transactional";

// ─── Guard ────────────────────────────────────────────────────────────────────

async function requirePlatform() {
  const u = await getCurrentUser();
  if (!u || !u.profile.isPlatformAdmin) throw new Error("غير مصرح");
  return u;
}

// ─── Paged lists (infinite scroll) ─────────────────────────────────────────────

/** A page of clinics (searched by name/slug, optionally by state), newest first. */
export async function clinicsPageAction(
  filters: { query?: string; active?: string },
  page: number
) {
  await requirePlatform();
  const q = filters.query?.trim();
  const where: Prisma.ClinicWhereInput = {
    ...(q && {
      OR: [{ name: { contains: q, mode: "insensitive" } }, { slug: { contains: q.toLowerCase() } }],
    }),
    ...(filters.active === "active" && { isActive: true }),
    ...(filters.active === "inactive" && { isActive: false }),
  };
  const result = await paginate(
    pageRequest(page),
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
          createdAt: true,
          aiCredit: { select: { unitBalance: true, lowUnitsThreshold: true, aiEnabled: true } },
          _count: { select: { members: true, doctors: true } },
        },
        ...args,
      }),
    () => prisma.clinic.count({ where })
  );
  // Units are Decimal: hand the client a plain number.
  return {
    ...result,
    items: result.items.map((c) => ({
      ...c,
      aiCredit: c.aiCredit && { ...c.aiCredit, unitBalance: c.aiCredit.unitBalance.toNumber() },
    })),
  };
}

/** A page of clinic requests (optionally one status), pending first, then newest. */
export async function requestsPageAction(filters: { status?: string }, page: number) {
  await requirePlatform();
  const status =
    filters.status && filters.status in ClinicRequestStatus
      ? (filters.status as ClinicRequestStatus)
      : undefined;
  const where: Prisma.ClinicRequestWhereInput = status ? { status } : {};
  return paginate(
    pageRequest(page),
    (args) =>
      prisma.clinicRequest.findMany({
        where,
        orderBy: [{ status: "asc" }, { createdAt: "desc" }, { id: "desc" }],
        include: { createdClinic: { select: { slug: true } } },
        ...args,
      }),
    () => prisma.clinicRequest.count({ where })
  );
}

/**
 * Attaches the new clinic's subdomain to the Vercel project, which is what makes
 * Vercel serve the host and issue its certificate.
 *
 * Best-effort by design, exactly like the invite email: the clinic row already
 * exists and committed, so a Vercel outage must not roll the creation back. A
 * failure leaves the clinic reachable only at the root domain's legacy path
 * until someone re-runs `node --env-file=.env scripts/backfill-clinic-domains.mjs`,
 * which is idempotent and picks up any clinic whose domain is missing.
 */
async function provisionClinicDomain(slug: string): Promise<{ ok: boolean }> {
  const result = await registerClinicDomain(slug);
  if (!result.ok) {
    console.error(`[vercel] could not register ${result.domain}: ${result.error}`);
    return { ok: false };
  }
  if (result.status === "registered" && !result.verified) {
    // DNS should already resolve via the wildcard, so this means the wildcard
    // record is missing or hasn't propagated — the cert won't issue until it does.
    console.warn(`[vercel] ${result.domain} attached but not yet verified (check DNS)`);
  }
  return { ok: true };
}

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
 * uniqueSlug then numbers. A platform admin can always set a nicer slug by hand.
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

async function uniqueSlug(base: string): Promise<string> {
  const root = slugify(base) || "clinic";
  let slug = root;
  let n = 1;
  // A reserved label is treated exactly like a taken one, so "admin" becomes
  // "admin-2" rather than shadowing the platform's own host.
  while (
    RESERVED_SUBDOMAINS.has(slug) ||
    (await prisma.clinic.findUnique({ where: { slug }, select: { id: true } }))
  ) {
    slug = `${root}-${++n}`;
  }
  return slug;
}

// ─── Public: request a new clinic ─────────────────────────────────────────────

export async function submitClinicRequest(formData: FormData) {
  const requesterName = (formData.get("requesterName") as string)?.trim();
  const requesterEmail = (formData.get("requesterEmail") as string)?.trim();
  const requestedClinicName = (formData.get("requestedClinicName") as string)?.trim();

  if (!requesterName || !requesterEmail || !requestedClinicName) {
    return { error: "الرجاء تعبئة الاسم والبريد واسم العيادة." };
  }

  await prisma.clinicRequest.create({
    data: {
      requesterName,
      requesterEmail,
      requesterPhone: (formData.get("requesterPhone") as string)?.trim() || null,
      requestedClinicName,
      requestedSlug: (formData.get("requestedSlug") as string)?.trim() || null,
      note: (formData.get("note") as string)?.trim() || null,
    },
  });

  // Best-effort acknowledgement — never block the request on email delivery.
  await sendRequestReceived({
    email: requesterEmail,
    requesterName,
    clinicName: requestedClinicName,
  }).catch(() => {});

  return { success: true };
}

// ─── Platform admin: manage requests ──────────────────────────────────────────

async function getOrCreateAuthUser(
  admin: ReturnType<typeof createAdminClient>,
  email: string,
  fullName: string,
  phone: string | null
): Promise<string> {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: globalThis.crypto.randomUUID(),
    email_confirm: true,
    user_metadata: { full_name: fullName, phone },
  });
  if (!error && data.user) return data.user.id;

  // Email already registered — reuse that account.
  const found = await findAuthUserIdByEmail(email);
  if (found) return found;

  throw new Error(error?.message ?? "تعذّر إنشاء حساب المستخدم");
}

export async function rejectClinicRequest(requestId: string) {
  const reviewer = await requirePlatform();
  const request = await prisma.clinicRequest.update({
    where: { id: requestId },
    data: {
      status: ClinicRequestStatus.REJECTED,
      reviewedById: reviewer.id,
      reviewedAt: new Date(),
    },
  });

  await sendClinicRejected({
    email: request.requesterEmail,
    requesterName: request.requesterName,
    clinicName: request.requestedClinicName,
  }).catch(() => {});

  revalidatePlatform();
  return { success: true };
}

// ─── Platform admin: manage clinics directly ──────────────────────────────────

/**
 * Create a clinic and its managing admin. With `requestId`, this is how a
 * pending clinic request is approved: the platform admin reviews (and may
 * correct) what the requester typed, and the request is marked APPROVED in the
 * same transaction that creates the clinic.
 */
export async function createClinic(formData: FormData) {
  const reviewer = await requirePlatform();
  const requestId = (formData.get("requestId") as string)?.trim() || null;
  if (requestId) {
    const request = await prisma.clinicRequest.findUnique({
      where: { id: requestId },
      select: { status: true },
    });
    if (!request) return { error: "الطلب غير موجود" };
    if (request.status !== ClinicRequestStatus.PENDING)
      return { error: "تمت معالجة هذا الطلب بالفعل" };
  }
  const name = (formData.get("name") as string)?.trim();
  if (!name) return { error: "اسم العيادة مطلوب" };

  const adminName = (formData.get("adminName") as string)?.trim();
  const adminEmail = (formData.get("adminEmail") as string)?.trim();
  const adminPhone = (formData.get("adminPhone") as string)?.trim() || null;
  if (!adminName || !adminEmail) {
    return { error: "اسم وبريد مدير العيادة مطلوبان" };
  }

  const admin = createAdminClient();
  try {
    // A slug typed by hand is used exactly as typed, or refused — silently
    // renaming it to "x-2" would hand the clinic a subdomain nobody chose.
    // Left empty, one is derived from the name and numbered until free.
    const typedSlug = (formData.get("slug") as string)?.trim().toLowerCase() ?? "";
    let slug: string;
    if (typedSlug) {
      if (slugify(typedSlug) !== typedSlug)
        return { error: "المعرّف يقبل حروفاً إنجليزية صغيرة وأرقاماً وشرطات فقط." };
      if (
        RESERVED_SUBDOMAINS.has(typedSlug) ||
        (await prisma.clinic.findUnique({ where: { slug: typedSlug }, select: { id: true } }))
      )
        return { error: "هذا المعرّف مستخدم بالفعل، اختر معرّفاً آخر." };
      slug = typedSlug;
    } else {
      slug = await uniqueSlug(name);
    }

    // Create (or reuse) the auth account that will manage this clinic, then set
    // it up as the clinic's ADMIN — same path as approving a clinic request.
    const userId = await getOrCreateAuthUser(admin, adminEmail, adminName, adminPhone);

    let profile = await prisma.profile.findUnique({ where: { id: userId } });
    if (!profile) {
      await new Promise((r) => setTimeout(r, 500));
      profile = await prisma.profile.findUnique({ where: { id: userId } });
    }
    if (!profile) {
      await prisma.profile.create({
        data: { id: userId, fullName: adminName, phone: adminPhone },
      });
    }

    const clinic = await prisma.$transaction(async (tx) => {
      const c = await tx.clinic.create({
        data: {
          name,
          slug,
          logoUrl: (formData.get("logoUrl") as string)?.trim() || null,
          primaryColor: (formData.get("primaryColor") as string)?.trim() || null,
          accentColor: (formData.get("accentColor") as string)?.trim() || null,
          kind:
            formData.get("kind") === ClinicKind.SOLO_DOCTOR
              ? ClinicKind.SOLO_DOCTOR
              : ClinicKind.CENTER,
        },
      });
      // Every clinic must have at least one branch.
      await tx.branch.create({
        data: { clinicId: c.id, name: "الفرع الرئيسي", isMain: true },
      });
      await tx.clinicMember.upsert({
        where: { userId_clinicId: { userId, clinicId: c.id } },
        update: { role: Role.ADMIN },
        create: { userId, clinicId: c.id, role: Role.ADMIN },
      });
      if (requestId) {
        // Guarded on PENDING so two admins approving at once can't both win:
        // the loser's count is 0 and its whole transaction rolls back.
        const { count } = await tx.clinicRequest.updateMany({
          where: { id: requestId, status: ClinicRequestStatus.PENDING },
          data: {
            status: ClinicRequestStatus.APPROVED,
            reviewedById: reviewer.id,
            reviewedAt: new Date(),
            createdClinicId: c.id,
          },
        });
        if (count === 0) throw new Error("تمت معالجة هذا الطلب بالفعل");
      }
      return c;
    });

    await ensureClinicAiCredit(clinic.id);
    await seedDefaultClinicRoles(clinic.id);

    const domain = await provisionClinicDomain(clinic.slug);

    // Invite the clinic admin to set their password (best-effort). A request's
    // requester gets the "your request was approved" wording.
    const sendInvite = requestId ? sendClinicApprovedInvite : sendClinicCreatedInvite;
    const invite = await sendInvite({
      email: adminEmail,
      name: adminName,
      clinicName: clinic.name,
      // Open on the clinic's own host — but only once its domain is live;
      // until then the root domain is the one that is guaranteed to resolve.
      clinicSlug: domain.ok ? clinic.slug : null,
    }).catch((e) => ({
      ok: false as const,
      error: e instanceof Error ? e.message : "email failed",
    }));

    revalidatePlatform();
    return {
      success: true,
      clinicId: clinic.id,
      slug: clinic.slug,
      emailSent: invite.ok,
      domainReady: domain.ok,
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "فشل إنشاء العيادة" };
  }
}

/**
 * A signed upload slot for a clinic logo (platform admin only). The browser
 * uploads the file directly to Storage, then puts the returned `publicUrl` in
 * the clinic form's logo field — saved with the rest of the form.
 */
export async function clinicLogoUploadAction(args: {
  clinicId?: string | null;
  mimeType: string;
  size: number;
}) {
  await requirePlatform();
  if (args.size > CLINIC_LOGO_MAX_BYTES) {
    return { error: "حجم الشعار كبير، الحد الأقصى 2 ميجابايت." };
  }
  try {
    const scope = args.clinicId && /^[0-9a-f-]{36}$/i.test(args.clinicId) ? args.clinicId : "new";
    const data = await createClinicLogoUploadUrl({ scope, mimeType: args.mimeType });
    return { data };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "تعذّر رفع الشعار" };
  }
}

export async function updateClinic(clinicId: string, formData: FormData) {
  await requirePlatform();
  try {
    await prisma.clinic.update({
      where: { id: clinicId },
      data: {
        ...(formData.has("name") && {
          name: (formData.get("name") as string).trim(),
        }),
        ...(formData.has("logoUrl") && {
          logoUrl: (formData.get("logoUrl") as string).trim() || null,
        }),
        ...(formData.has("primaryColor") && {
          primaryColor: (formData.get("primaryColor") as string).trim() || null,
        }),
        ...(formData.has("accentColor") && {
          accentColor: (formData.get("accentColor") as string).trim() || null,
        }),
        ...(formData.has("description") && {
          description: (formData.get("description") as string).trim() || null,
        }),
        ...(formData.has("isActive") && {
          isActive: formData.get("isActive") === "true",
        }),
      },
    });
    revalidatePlatform();
    return { success: true as const };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "فشل تحديث العيادة" };
  }
}

/**
 * Add a clinic ADMIN with a login that works immediately: the platform admin
 * types the email and password, and no confirmation or invite email is sent.
 * The email does not have to be a real inbox.
 */
/** Adds a manager or a staff member to the clinic with a typed password. */
export async function createClinicMemberAction(clinicId: string, values: unknown) {
  await requirePlatform();
  const parsed = createClinicMemberSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };
  const v = parsed.data;
  const res = await createMemberWithPassword({
    clinicId,
    fullName: v.fullName,
    email: v.email,
    password: v.password,
    assignment: v.kind === "admin" ? { kind: "admin" } : { kind: "role", roleId: v.roleId },
    branches: v.allBranches ? { all: true } : { all: false, branchIds: v.branchIds },
  });
  if (!res.ok) return { error: res.error };
  revalidatePlatform();
  return { success: true as const };
}

/**
 * Save the clinic's AI instructions (about / rules / restrictions / workflow /
 * special cases). Platform admin only — clinic admins never see or edit them.
 */
export async function updateClinicAiProfileAction(clinicId: string, values: unknown) {
  await requirePlatform();
  const parsed = clinicAiProfileSchema.safeParse(values);
  if (!parsed.success) return { error: "بيانات غير صالحة" };
  try {
    await saveClinicAiProfile(clinicId, parsed.data);
    revalidatePlatform();
    return { success: true as const };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "فشل حفظ تعليمات المساعد" };
  }
}

/**
 * Switch a clinic between CENTER and SOLO_DOCTOR. Platform admin only — clinic
 * admins never change their own kind. Data is untouched (the solo doctor is an
 * ordinary Doctor row); only presentation and agent behaviour follow the flag.
 */
export async function setClinicKindAction(clinicId: string, kind: ClinicKind) {
  await requirePlatform();
  if (kind !== ClinicKind.CENTER && kind !== ClinicKind.SOLO_DOCTOR)
    return { error: "نوع العيادة غير صالح" };
  const res = await setClinicKind(clinicId, kind);
  if (!res.ok) return { error: res.error };
  revalidatePlatform();
  // The clinic's landing page and dashboard both render differently per kind.
  revalidatePath("/", "layout");
  return { success: true as const };
}
