import type { CurrentRecord, RecordKind, SiteData } from "./types";

/**
 * The page of one service or one doctor. The sections on it are the ordinary
 * ones; they show only what belongs to that record, because the data they get
 * is narrowed here: its doctors, its cases, its reviews, its questions.
 *
 * `href` picks the record by its address; without one it is the first, which is
 * how the builder previews the page. null = there is no such record.
 */
export function recordPage(
  kind: RecordKind,
  data: SiteData,
  href?: string
): { record: CurrentRecord; data: SiteData } | null {
  const at = (x: { href?: string | null }) => href === undefined || x.href === href;

  if (kind === "service") {
    const service = data.services.find(at);
    if (!service) return null;
    return {
      record: { kind, service },
      data: {
        ...data,
        services: data.services.filter(
          (s) => s.id !== service.id && s.specialtyId === service.specialtyId
        ),
        // A clinic that never said who provides what: everyone in the specialty.
        doctors: data.doctors.filter((d) =>
          d.serviceIds?.length
            ? d.serviceIds.includes(service.id)
            : d.specialtyId === service.specialtyId
        ),
        faqs: data.faqs.filter((f) => f.serviceId === service.id),
        results: data.results.filter((r) => r.serviceId === service.id),
        reviews: data.reviews.filter((r) => r.serviceId === service.id),
      },
    };
  }

  const doctor = data.doctors.find(at);
  if (!doctor) return null;
  return {
    record: { kind, doctor },
    data: {
      ...data,
      services: data.services.filter((s) =>
        doctor.serviceIds?.length
          ? doctor.serviceIds.includes(s.id)
          : s.specialtyId === doctor.specialtyId
      ),
      doctors: data.doctors.filter(
        (d) => d.id !== doctor.id && d.specialtyId === doctor.specialtyId
      ),
      faqs: data.faqs.filter((f) => !f.serviceId),
      results: data.results.filter((r) => r.doctorId === doctor.id),
      reviews: data.reviews.filter((r) => r.doctorId === doctor.id),
    },
  };
}
