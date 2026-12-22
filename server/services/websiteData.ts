import "server-only";
import { unstable_cache } from "next/cache";
import { PhoneType, SocialPlatform, type BranchHours, type DayOfWeek } from "@prisma/client";
import { doctorTitleLabel, practitionerName } from "@/lib/doctor-title";
import { suggestOfferLabel } from "@/lib/offers";
import { phoneFromChat } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { freeSlug, slugify } from "@/lib/website/slug";
import type {
  L10n,
  ReviewSource,
  SiteData,
  SiteOffer,
  SitePrice,
  SiteSpecialty,
} from "@/lib/website/types";
import { listPublicServices, type PublicService } from "./catalog";
import { getAvailableDaysForBooking } from "./doctors";
import { loadLiveOffers, type LiveOffer } from "./offers";
import { listPackages } from "./packages";

/**
 * The clinic's records in the shape the website components read. Only what
 * patients may see: notes for the AI or the staff never pass through here.
 */

/** Records are written in one language. The site shows it wherever English is missing. */
const l = (text: string | null | undefined): L10n => ({ ar: text?.trim() ?? "", en: "" });
const orNull = (text: string | null | undefined) => (text?.trim() ? l(text) : null);

// ─── Addresses ─────────────────────────────────────────────────────────────────

/**
 * Gives an address to every service and doctor that has none. It is kept when
 * the name changes later, so links to the page go on working.
 */
async function ensureSlugs(clinicId: string) {
  const [services, doctors] = await Promise.all([
    prisma.service.findMany({ where: { clinicId }, select: { id: true, name: true, slug: true } }),
    prisma.doctor.findMany({
      where: { clinicId },
      select: { id: true, fullName: true, slug: true },
    }),
  ]);
  const fill = async (
    rows: { id: string; name: string; slug: string | null }[],
    save: (id: string, slug: string) => Promise<unknown>
  ) => {
    const taken = new Set(rows.flatMap((r) => r.slug ?? []));
    for (const row of rows)
      if (!row.slug) await save(row.id, freeSlug(slugify(row.name), taken)).catch(() => {});
  };
  // Two visits at once may try the same one; the unique index lets one through
  // and the next visit fills what is left.
  await fill(services, (id, slug) =>
    prisma.service.updateMany({ where: { id, slug: null }, data: { slug } })
  );
  await fill(
    doctors.map((d) => ({ ...d, name: d.fullName })),
    (id, slug) => prisma.doctor.updateMany({ where: { id, slug: null }, data: { slug } })
  );
}

// ─── Wording ───────────────────────────────────────────────────────────────────

const WEEK: DayOfWeek[] = ["SAT", "SUN", "MON", "TUE", "WED", "THU", "FRI"];
const DAY_NAME: Record<DayOfWeek, string> = {
  SAT: "السبت",
  SUN: "الأحد",
  MON: "الإثنين",
  TUE: "الثلاثاء",
  WED: "الأربعاء",
  THU: "الخميس",
  FRI: "الجمعة",
};

function clock(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const figure = (n: number) => n.toLocaleString("ar-EG");
  return `${figure(h % 12 || 12)}${m ? `:${figure(m).padStart(2, "٠")}` : ""} ${h < 12 ? "ص" : "م"}`;
}

/** Neighbouring days with the same hours share a row: "السبت – الأربعاء". */
export function hoursRows(
  hours: Pick<BranchHours, "dayOfWeek" | "isClosed" | "openTime" | "closeTime">[]
) {
  const rows: { from: DayOfWeek; to: DayOfWeek; time: string }[] = [];
  for (const day of WEEK) {
    const h = hours.find((x) => x.dayOfWeek === day);
    if (!h) continue;
    const time =
      h.isClosed || !h.openTime || !h.closeTime
        ? "مغلق"
        : `${clock(h.openTime)} – ${clock(h.closeTime)}`;
    const last = rows.at(-1);
    if (last && last.time === time && WEEK.indexOf(last.to) === WEEK.indexOf(day) - 1)
      last.to = day;
    else rows.push({ from: day, to: day, time });
  }
  return rows.map(({ from, to, time }) => ({
    days: l(
      from === to
        ? DAY_NAME[from]
        : from === "SAT" && to === "FRI"
          ? "يوميًا"
          : `${DAY_NAME[from]} – ${DAY_NAME[to]}`
    ),
    time: l(time),
  }));
}

function priceOf(s: PublicService): SitePrice | null {
  switch (s.pricingType) {
    case "FREE":
      return { type: "fixed", amount: 0 };
    case "FIXED":
      return s.price === null ? null : { type: "fixed", amount: s.price };
    case "STARTING_FROM":
      return s.price === null ? null : { type: "from", amount: s.price };
    case "PER_UNIT":
      return s.price === null
        ? null
        : { type: "unit", amount: s.price, unit: l(s.unitLabel ?? "وحدة") };
    case "TIERED":
      return s.tiers.length
        ? { type: "from", amount: Math.min(...s.tiers.map((t) => t.price)) }
        : null;
    case "AFTER_SERVICE":
      return { type: "after", min: s.priceMin, max: s.priceMax };
  }
}

const figure = (n: number) => n.toLocaleString("ar-EG", { maximumFractionDigits: 2 });

function offerOf(offer: LiveOffer, names: Map<string, string>): SiteOffer {
  const badge = {
    PERCENT_OFF: `${figure(offer.value ?? 0)}٪`,
    AMOUNT_OFF: `${figure(offer.value ?? 0)} ج`,
    FIXED_PRICE: `${figure(offer.value ?? 0)} ج`,
    BUY_X_GET_Y: `${figure(offer.buyQty ?? 1)} + ${figure(offer.getQty ?? 1)}`,
    BONUS_UNITS: `+${figure(offer.value ?? 0)}`,
  }[offer.type];
  const on = [...offer.serviceIds, ...offer.packageIds, ...offer.categoryIds].flatMap(
    (id) => names.get(id) ?? []
  );
  return {
    id: offer.id,
    label: l(offer.label || suggestOfferLabel(offer)),
    details: l(
      on.length ? `على ${on.slice(0, 4).join("، ")}${on.length > 4 ? " وغيرها" : ""}` : ""
    ),
    badge: l(badge),
    endsAt: offer.endsAt,
  };
}

const SOCIALS: Partial<Record<SocialPlatform, SiteData["socials"][number]["platform"]>> = {
  FACEBOOK: "facebook",
  INSTAGRAM: "instagram",
  TIKTOK: "tiktok",
  YOUTUBE: "youtube",
};

/** The first day each doctor can be booked. A few at a time, to spare the database. */
async function firstFreeDays(doctorIds: string[]) {
  const days = new Map<string, string>();
  for (let i = 0; i < doctorIds.length; i += 5)
    await Promise.all(
      doctorIds.slice(i, i + 5).map(async (id) => {
        const [first] = await getAvailableDaysForBooking(id, 30);
        if (first) days.set(id, first.date);
      })
    );
  return days;
}

const dayText = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("ar-EG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

// ─── Everything ────────────────────────────────────────────────────────────────

export async function loadSiteData(clinicId: string): Promise<SiteData> {
  await ensureSlugs(clinicId);
  const active = { clinicId, isActive: true };
  const inOrder = [{ sortOrder: "asc" as const }, { createdAt: "desc" as const }];
  const [
    clinic,
    branches,
    specialties,
    categories,
    doctors,
    services,
    serviceExtras,
    packages,
    offers,
    reviews,
    ratings,
    cases,
    faqs,
  ] = await Promise.all([
    prisma.clinic.findUniqueOrThrow({
      where: { id: clinicId },
      select: {
        name: true,
        description: true,
        tagline: true,
        email: true,
        logoUrl: true,
        phones: { orderBy: { isPrimary: "desc" } },
        socials: true,
      },
    }),
    prisma.branch.findMany({
      where: active,
      include: { phones: { orderBy: { isPrimary: "desc" } }, hours: true },
      orderBy: [{ isMain: "desc" }, { createdAt: "asc" }],
    }),
    prisma.specialty.findMany({ where: { clinicId }, orderBy: { createdAt: "asc" } }),
    prisma.category.findMany({ where: active, orderBy: { sortOrder: "asc" } }),
    prisma.doctor.findMany({
      where: active,
      include: {
        branches: { select: { branchId: true } },
        services: { select: { serviceId: true } },
      },
      orderBy: { fullName: "asc" },
    }),
    listPublicServices(clinicId),
    prisma.service.findMany({
      where: active,
      select: { id: true, details: true, imageUrl: true, slug: true },
    }),
    listPackages(clinicId, null),
    loadLiveOffers(clinicId, null),
    prisma.clinicReview.findMany({ where: active, orderBy: inOrder }),
    prisma.clinicRating.findMany({ where: { clinicId }, orderBy: { count: "desc" } }),
    prisma.clinicCase.findMany({ where: active, orderBy: inOrder }),
    prisma.clinicFaq.findMany({ where: active, orderBy: inOrder }),
  ]);
  const freeDays = await firstFreeDays(doctors.map((d) => d.id));
  const extras = new Map(serviceExtras.map((s) => [s.id, s]));
  const shownPackages = packages.filter(
    (p) => p.isActive && categories.some((c) => c.id === p.categoryId)
  );

  // Services belong to categories. A category shows under the specialty it is
  // linked to, or that has the same name; otherwise it is a group of its own.
  const groupOf = new Map<string, string>();
  for (const c of categories)
    groupOf.set(
      c.id,
      c.specialtyId ?? specialties.find((s) => s.name.trim() === c.name.trim())?.id ?? c.id
    );
  const groups: SiteSpecialty[] = [
    ...specialties.map((s) => ({
      id: s.id,
      name: l(s.name),
      description: l(s.description),
      icon: s.icon ?? "stethoscope",
      concerns: s.concerns.map(l),
      imageUrl: s.imageUrl,
    })),
    ...categories
      .filter((c) => groupOf.get(c.id) === c.id)
      .map((c) => ({
        id: c.id,
        name: l(c.name),
        description: l(""),
        icon: "stethoscope",
        concerns: [],
        imageUrl: null,
      })),
  ].filter(
    ({ id }) =>
      doctors.some((d) => d.specialtyId === id) ||
      services.some((s) => groupOf.get(s.categoryId) === id)
  );

  const names = new Map<string, string>([
    ...services.map((s) => [s.id, s.name] as const),
    ...packages.map((p) => [p.id, p.name] as const),
    ...categories.map((c) => [c.id, c.name] as const),
  ]);
  const doctorNames = new Map(doctors.map((d) => [d.id, practitionerName(d.fullName, d.title)]));
  const callable = (phones: { type: PhoneType; number: string }[]) =>
    phones.find((p) => p.type !== PhoneType.WHATSAPP)?.number ?? phones[0]?.number ?? null;
  const whatsapp = [...clinic.phones, ...branches.flatMap((b) => b.phones)].find(
    (p) => p.type === PhoneType.WHATSAPP
  );

  return {
    name: l(clinic.name),
    tagline: l(clinic.tagline || clinic.description?.split("\n")[0].slice(0, 160)),
    logoUrl: clinic.logoUrl,
    phone: callable(clinic.phones) ?? callable(branches.flatMap((b) => b.phones)),
    whatsapp: whatsapp ? phoneFromChat(whatsapp.number) : null,
    email: clinic.email,
    socials: clinic.socials.flatMap(({ platform, url }) => {
      const known = SOCIALS[platform];
      return known ? [{ platform: known, url }] : [];
    }),
    branches: branches.map((b) => ({
      id: b.id,
      name: l(b.name),
      address: l([b.address, b.nearestLandmark].filter(Boolean).join("، ")),
      // A branch without its own number is reached through the clinic's.
      phone: callable(b.phones) ?? callable(clinic.phones) ?? "",
      mapsUrl:
        b.mapsUrl ??
        (b.latitude && b.longitude
          ? `https://maps.google.com/?q=${b.latitude},${b.longitude}`
          : // No saved place: a search finds it better than a dead button.
            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              [clinic.name, b.name, b.address].filter(Boolean).join(" ")
            )}`),
      hours: hoursRows(b.hours),
      images: b.imageUrls,
    })),
    specialties: groups,
    doctors: doctors.map((d) => {
      const free = freeDays.get(d.id) ?? null;
      return {
        id: d.id,
        name: l(practitionerName(d.fullName, d.title)),
        title: l(doctorTitleLabel(d.title, d.sex)),
        specialtyId: d.specialtyId,
        photoUrl: d.photoUrl,
        yearsOfExperience: d.yearsOfExperience,
        expertise: l(d.expertiseAreas || d.qualifications),
        bio: l(d.bio),
        branchIds: d.branches.map((b) => b.branchId),
        nextSlot: free ? l(dayText(free)) : null,
        nextSlotAt: free,
        href: d.slug ? `/doctors/${d.slug}` : null,
        serviceIds: d.services.map((s) => s.serviceId),
      };
    }),
    services: services.map((s) => {
      const extra = extras.get(s.id);
      return {
        id: s.id,
        specialtyId: groupOf.get(s.categoryId) ?? s.categoryId,
        name: l(s.name),
        description: l(s.description),
        price: priceOf(s),
        durationMin: s.durationMin,
        imageUrl: extra?.imageUrl ?? null,
        details: orNull(extra?.details),
        href: extra?.slug ? `/services/${extra.slug}` : null,
        preparation: orNull(s.prepInstructions),
        bookable: s.bookable,
      };
    }),
    packages: shownPackages.map((p) => ({
      id: p.id,
      name: l(p.name),
      description: l(p.description),
      price: p.price,
      validityDays: p.validityDays,
      items: p.items.map((i) => ({
        name: l(
          i.categoryId
            ? `كل ${names.get(i.categoryId) ?? "الخدمات"}`
            : i.serviceIds.flatMap((id) => names.get(id) ?? []).join("، ")
        ),
        quantity: i.quantity,
        unit: i.creditType === "UNITS" ? ("unit" as const) : ("session" as const),
      })),
    })),
    offers: offers.map((o) => offerOf(o, names)),
    reviews: reviews.map((r) => ({
      id: r.id,
      author: l(r.author),
      text: l(r.text),
      rating: r.rating,
      about: orNull(
        (r.serviceId && names.get(r.serviceId)) ||
          (r.doctorId && doctorNames.get(r.doctorId)) ||
          null
      ),
      source: r.source.toLowerCase() as ReviewSource,
      url: r.url,
      photoUrl: r.photoUrl,
      serviceId: r.serviceId,
      doctorId: r.doctorId,
    })),
    ratings: ratings.map((r) => ({
      source: r.source.toLowerCase() as ReviewSource,
      average: Number(r.average),
      count: r.count,
      url: r.url,
    })),
    faqs: faqs.map((f) => ({
      id: f.id,
      serviceId: f.serviceId && names.has(f.serviceId) ? f.serviceId : null,
      question: l(f.question),
      answer: l(f.answer),
    })),
    results: cases.map((c) => ({
      id: c.id,
      title: l(c.title),
      note: l(c.note),
      serviceId: c.serviceId && names.has(c.serviceId) ? c.serviceId : null,
      beforeUrl: c.beforeUrl,
      afterUrl: c.afterUrl,
      doctorId: c.doctorId,
    })),
  };
}

export const siteDataTag = (clinicId: string) => `website-data:${clinicId}`;

/**
 * The same, for visitors. Prices and free days change in many places of the
 * app, so the copy is at most a minute old instead of waiting to be told.
 */
export const getPublicSiteData = (clinicId: string): Promise<SiteData> =>
  unstable_cache(() => loadSiteData(clinicId), ["website-data", clinicId], {
    revalidate: 60,
    tags: [siteDataTag(clinicId)],
  })();
