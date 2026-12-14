import "server-only";
import { AppointmentStatus, type DayOfWeek } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ClinicSummary } from "@/lib/auth";
import { creditLineText } from "@/lib/packages";
import type {
  SiteBranch,
  SiteData,
  SiteDoctor,
  SitePhone,
  SiteService,
  SitePackage,
} from "@/lib/site/data";
import { money, offerPrice, shortDate, sitePrice } from "@/lib/site/price";
import type { Locale, LText, SectionType, SiteDocument } from "@/lib/site/schema";
import { pick, type SiteDay } from "@/lib/site/text";
import { listCategories, listPublicServices } from "@/server/services/catalog";
import { listPackages } from "@/server/services/packages";
import { listBranches } from "@/server/services/branches";

/** The database's weekday codes as the site layer names them. */
const SITE_DAY: Record<DayOfWeek, SiteDay> = {
  SUN: "SUNDAY",
  MON: "MONDAY",
  TUE: "TUESDAY",
  WED: "WEDNESDAY",
  THU: "THURSDAY",
  FRI: "FRIDAY",
  SAT: "SATURDAY",
};

// Loads the clinic records a website needs, in the page's language, reduced to
// what is public. Only the tables that the document's sections use are read.

const TITLE_EN: Record<string, string> = {
  DOCTOR: "Doctor",
  SPECIALIST: "Specialist",
  CONSULTANT: "Consultant",
  NURSE: "Nurse",
  TECHNICIAN: "Technician",
  SPECIALIST_THERAPIST: "Therapist",
};
const TITLE_AR: Record<string, [male: string, female: string]> = {
  DOCTOR: ["طبيب", "طبيبة"],
  SPECIALIST: ["أخصائي", "أخصائية"],
  CONSULTANT: ["استشاري", "استشارية"],
  NURSE: ["ممرض", "ممرضة"],
  TECHNICIAN: ["فني", "فنية"],
  SPECIALIST_THERAPIST: ["أخصائي علاج", "أخصائية علاج"],
};
const NON_PHYSICIAN = new Set(["NURSE", "TECHNICIAN", "SPECIALIST_THERAPIST"]);

/** Free text entered one item per line (or separated by ";" or " - ") → a clean list. */
function lines(text: string | null | undefined): string[] {
  return (text ?? "")
    .split(/\r?\n|[؛;]|(?:\s[-–•]\s)/)
    .map((s) => s.replace(/^[\s\-–•*·]+/, "").trim())
    .filter(Boolean);
}

/** Which section types need which records. */
const NEEDS: Record<string, readonly SectionType[]> = {
  doctors: ["doctors", "specialties", "hero", "booking", "stats"],
  services: ["services", "offers", "hero", "stats"],
  packages: ["packages"],
  faqs: ["faq"],
  testimonials: ["testimonials"],
};

export async function loadSiteData(
  clinic: ClinicSummary,
  doc: SiteDocument,
  locale: Locale
): Promise<SiteData> {
  const types = new Set(doc.sections.filter((s) => !s.hidden).map((s) => s.type));
  const needs = (key: keyof typeof NEEDS) => NEEDS[key].some((t) => types.has(t));
  const solo = clinic.kind === "SOLO_DOCTOR";

  // Clinic data is stored in one language; `dataText` carries its translation
  // for the site's other language.
  const overlay = doc.dataText[locale] ?? {};
  const tr = (key: string, value: string | null | undefined): string =>
    overlay[key]?.trim() || (value ?? "").trim();

  const [
    info,
    doctorRows,
    serviceRows,
    serviceImages,
    categoryRows,
    packageRows,
    branchRows,
    phoneRows,
    socialRows,
    faqRows,
    testimonialRows,
    visits,
  ] = await Promise.all([
    prisma.clinic.findUnique({
      where: { id: clinic.id },
      select: { description: true, timezone: true },
    }),
    needs("doctors") || solo
      ? prisma.doctor.findMany({
          where: { clinicId: clinic.id, isActive: true },
          orderBy: { fullName: "asc" },
          include: {
            specialty: { select: { id: true, name: true } },
            services: {
              where: { service: { isActive: true } },
              select: { service: { select: { id: true, name: true, sortOrder: true } } },
            },
          },
        })
      : [],
    needs("services") ? listPublicServices(clinic.id) : [],
    needs("services")
      ? prisma.service.findMany({
          where: { clinicId: clinic.id, imageUrl: { not: null } },
          select: { id: true, imageUrl: true },
        })
      : [],
    needs("services") || needs("packages") ? listCategories(clinic.id) : [],
    needs("packages") ? listPackages(clinic.id, null) : [],
    listBranches(clinic.id, { activeOnly: true }),
    prisma.clinicPhone.findMany({
      where: { clinicId: clinic.id },
      orderBy: [{ isPrimary: "desc" }, { number: "asc" }],
    }),
    prisma.clinicSocial.findMany({ where: { clinicId: clinic.id } }),
    needs("faqs")
      ? prisma.clinicFaq.findMany({
          where: { clinicId: clinic.id, isActive: true },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        })
      : [],
    needs("testimonials")
      ? prisma.clinicTestimonial.findMany({
          where: { clinicId: clinic.id, isActive: true },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        })
      : [],
    types.has("stats")
      ? prisma.appointment.count({
          where: { clinicId: clinic.id, status: AppointmentStatus.COMPLETED },
        })
      : 0,
  ]);

  // ── Doctors ────────────────────────────────────────────────────────────────
  const doctors: SiteDoctor[] = doctorRows.map((d) => {
    const name = tr(`doctor.${d.id}.name`, d.fullName);
    const specialty = d.specialty ? tr(`specialty.${d.specialty.id}.name`, d.specialty.name) : "";
    const titleLabel = d.title
      ? locale === "ar"
        ? TITLE_AR[d.title]?.[d.sex === "FEMALE" ? 1 : 0]
        : TITLE_EN[d.title]
      : "";
    const physician = !d.title || !NON_PHYSICIAN.has(d.title);
    const sorted = d.services.map((s) => s.service).sort((a, b) => a.sortOrder - b.sortOrder);
    return {
      id: d.id,
      name: d.fullName,
      displayName: physician ? `${locale === "ar" ? "د." : "Dr."} ${name}` : name,
      subtitle: [titleLabel, specialty].filter(Boolean).join(locale === "ar" ? " " : ", "),
      specialtyId: d.specialty?.id ?? null,
      specialty,
      bio: tr(`doctor.${d.id}.bio`, d.bio),
      qualifications: lines(tr(`doctor.${d.id}.qualifications`, d.qualifications)),
      expertise: lines(tr(`doctor.${d.id}.expertise`, d.expertiseAreas)),
      years: d.yearsOfExperience,
      photoUrl: d.photoUrl,
      sex: d.sex,
      acceptsChildren: d.acceptsChildren,
      services: sorted.map((s) => tr(`service.${s.id}.name`, s.name)),
      booking: {
        name: d.fullName,
        displayName: physician ? `د. ${d.fullName}` : d.fullName,
        specialty: d.specialty?.name ?? "",
        services: sorted.map((s) => s.name),
      },
    };
  });

  const specialtyCount = new Map<string, { id: string; name: string; count: number }>();
  for (const d of doctors) {
    if (!d.specialtyId) continue;
    const row = specialtyCount.get(d.specialtyId) ?? {
      id: d.specialtyId,
      name: d.specialty,
      count: 0,
    };
    row.count += 1;
    specialtyCount.set(d.specialtyId, row);
  }

  // ── Catalog ────────────────────────────────────────────────────────────────
  const imageOf = new Map(serviceImages.map((s) => [s.id, s.imageUrl]));
  const activeCategories = categoryRows.filter((c) => c.isActive);
  const categoryName = (id: string, fallback?: string) =>
    tr(`category.${id}.name`, fallback ?? categoryRows.find((c) => c.id === id)?.name);

  const services: SiteService[] = serviceRows.map((s) => {
    const unitLabel = s.unitLabel ? tr(`service.${s.id}.unit`, s.unitLabel) : null;
    return {
      id: s.id,
      name: tr(`service.${s.id}.name`, s.name),
      categoryId: s.categoryId,
      categoryName: categoryName(s.categoryId, s.categoryName),
      description: tr(`service.${s.id}.description`, s.description),
      imageUrl: imageOf.get(s.id) ?? null,
      duration: s.durationMin ? `${s.durationMin} ${locale === "ar" ? "دقيقة" : "min"}` : "",
      bookable: s.bookable,
      price: sitePrice({ ...s, unitLabel }, locale),
      offer:
        s.offer && s.offer.price != null
          ? {
              label: tr(`offer.${s.offer.id}.label`, s.offer.label),
              price: offerPrice(s.offer.price, { pricingType: s.pricingType, unitLabel }, locale),
              endsOn: s.offer.endsAt ? shortDate(s.offer.endsAt, locale) : "",
            }
          : null,
    };
  });

  const serviceName = new Map(services.map((s) => [s.id, s.name]));
  const packages: SitePackage[] = packageRows
    .filter((p) => p.isActive && activeCategories.some((c) => c.id === p.categoryId))
    .map((p) => ({
      id: p.id,
      name: tr(`package.${p.id}.name`, p.name),
      categoryName: categoryName(p.categoryId),
      description: tr(`package.${p.id}.description`, p.description),
      terms: tr(`package.${p.id}.terms`, p.terms),
      // The credit lines are composed in Arabic; a translation, when given,
      // replaces the whole list (one line per item).
      includes: overlay[`package.${p.id}.includes`]
        ? lines(overlay[`package.${p.id}.includes`])
        : p.items.map((i) =>
            creditLineText(i, {
              category: (id) => categoryRows.find((c) => c.id === id)?.name,
              service: (id) => serviceName.get(id),
            })
          ),
      price: {
        text: money(p.price, locale),
        amount: money(p.price, locale).split(" ")[0],
        unit: money(p.price, locale).split(" ").slice(1).join(" "),
        prefix: "",
      },
      priceValue: p.price,
      validityDays: p.validityDays,
      branches: branchRows
        .filter((b) => p.allBranches || p.branches.some((r) => r.branchId === b.id))
        .map((b) => ({ id: b.id, name: b.name })),
    }));

  // ── Branches and contact ───────────────────────────────────────────────────
  const toPhone = (p: { type: SitePhone["type"]; number: string; label: string | null }) => ({
    type: p.type,
    number: p.number,
    label: p.label ?? "",
  });
  const branches: SiteBranch[] = branchRows.map((b) => ({
    id: b.id,
    name: tr(`branch.${b.id}.name`, b.name),
    isMain: b.isMain,
    address: tr(`branch.${b.id}.address`, b.address),
    mapsUrl: b.mapsUrl,
    latitude: b.latitude ? Number(b.latitude) : null,
    longitude: b.longitude ? Number(b.longitude) : null,
    landmark: tr(`branch.${b.id}.landmark`, b.nearestLandmark),
    directions: tr(`branch.${b.id}.directions`, b.directions),
    hasParking: b.hasParking,
    phones: b.phones.map(toPhone),
    hours: b.hours.map((h) => ({
      day: SITE_DAY[h.dayOfWeek],
      closed: h.isClosed,
      open: h.openTime,
      close: h.closeTime,
    })),
  }));
  const phones = phoneRows.map(toPhone);
  const everyPhone = [...phones, ...branches.flatMap((b) => b.phones)];

  const l = (value: unknown) => pick(value as LText, locale);

  return {
    locale,
    clinic: {
      id: clinic.id,
      slug: clinic.slug,
      kind: clinic.kind,
      name: pick(doc.brand.name, locale) || clinic.name,
      tagline: pick(doc.brand.tagline, locale),
      description: tr("clinic.description", info?.description),
      logoUrl: doc.brand.logoUrl ?? clinic.logoUrl,
      timezone: info?.timezone ?? "Africa/Cairo",
    },
    showPrices: doc.settings.showPrices,
    soloDoctor: solo ? (doctors[0] ?? null) : null,
    doctors,
    specialties: [...specialtyCount.values()].sort((a, b) => b.count - a.count),
    categories: activeCategories
      .filter((c) => services.some((s) => s.categoryId === c.id))
      .map((c) => ({ id: c.id, name: categoryName(c.id, c.name) })),
    services,
    packages,
    branches,
    phones,
    socials: socialRows.map((s) => ({ platform: s.platform, url: s.url })),
    faqs: faqRows
      .map((f) => ({ id: f.id, question: l(f.question), answer: l(f.answer) }))
      .filter((f) => f.question && f.answer),
    testimonials: testimonialRows
      .map((t) => ({
        id: t.id,
        name: t.authorName,
        note: l(t.authorNote),
        quote: l(t.quote),
        rating: t.rating,
      }))
      .filter((t) => t.quote),
    counts: {
      doctors: doctors.length,
      services: services.length,
      branches: branches.length,
      visits,
    },
    whatsapp: everyPhone.find((p) => p.type === "WHATSAPP")?.number ?? null,
    callNumber:
      everyPhone.find((p) => p.type !== "WHATSAPP")?.number ?? everyPhone[0]?.number ?? null,
  };
}
