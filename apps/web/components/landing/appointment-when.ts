import type { PatientAppointment } from "@clinica/core/server/services/appointments";
import { formatSlotDate, formatSlotTime, visitDate } from "@clinica/core/lib/slot-time";

/**
 * One-line "when" for an appointment — e.g. "الأحد 12 أكتوبر · 10:00 ص" or
 * "الأحد 12 أكتوبر · دورك رقم 3". Shared by the hero's next-visit banner and
 * the patient's appointments section.
 */
export function describeWhen(appt: PatientAppointment): string {
  const date = visitDate(appt);
  const day = date ? formatSlotDate(date, { weekday: "long", day: "numeric", month: "long" }) : "";
  const time = appt.slot
    ? formatSlotTime(appt.slot.startTime)
    : appt.dayOnly
      ? (appt.scheduledTime ?? "سيتم التواصل لتحديد الوقت")
      : appt.orderNumber != null
        ? `دورك رقم ${appt.orderNumber}`
        : appt.arrivalBased
          ? "رقمك عند الوصول"
          : "";
  return [day, time].filter(Boolean).join(" · ");
}
