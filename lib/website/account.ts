import { APPOINTMENT_STATUS_LABELS, PROCEDURE_KIND_LABELS } from "@/lib/labels";
import { creditLineText, PATIENT_PACKAGE_STATUS_LABEL } from "@/lib/packages";
import { formatClock, formatSlotDate, formatSlotTime, visitDate } from "@/lib/slot-time";
import type { PatientAppointment } from "@/server/services/appointments";
import type { PatientPackageView } from "@/server/services/packages";
import type { TreatmentRecordView } from "@/server/services/treatments";

/** The patient's own page, already worded. Websites are in Arabic only for now. */

export interface VisitView {
  id: string;
  /** "الأحد ٢٠ ديسمبر" */
  day: string;
  /** The hour, the place in the queue, or what happens instead. */
  time: string;
  doctor: string;
  specialty: string;
  services: string;
  branch: string | null;
  status: string;
  canCancel: boolean;
  href: string;
}
export interface RecordView {
  id: string;
  day: string;
  doctor: string;
  diagnosis: string | null;
  complaint: string | null;
  notes: string | null;
  procedures: string[];
  medicines: { name: string; how: string }[];
  followUp: string | null;
}
export interface PackageView {
  id: string;
  name: string;
  /** "صالحة حتى …", or why it can no longer be used. */
  state: string;
  active: boolean;
  unpaid: boolean;
  branch: string;
  credits: { id: string; name: string; left: number; total: number }[];
}
export interface AccountView {
  upcoming: VisitView[];
  past: { items: VisitView[]; hasMore: boolean };
  records: { items: RecordView[]; hasMore: boolean };
  packages: PackageView[];
}

const DAY = { weekday: "long", day: "numeric", month: "long" } as const;
const figure = (n: number) => n.toLocaleString("ar-EG");

function timeOf(a: PatientAppointment): string {
  if (a.slot) return formatSlotTime(a.slot.startTime, { hour: "numeric", minute: "2-digit" });
  if (a.dayOnly)
    return a.scheduledTime ? formatClock(a.scheduledTime) : "تتصل بك العيادة لتحديد الساعة";
  if (a.orderNumber !== null)
    return [
      `دورك رقم ${figure(a.orderNumber)}`,
      a.expectedTime && `قرابة ${formatClock(a.expectedTime)}`,
      // 0 = the doctor has not started yet.
      !!a.currentOrder && `يدخل الآن رقم ${figure(a.currentOrder)}`,
    ]
      .filter(Boolean)
      .join("، ");
  return a.arrivalBased ? "بأسبقية الحضور" : "";
}

export function visitView(a: PatientAppointment): VisitView {
  const date = visitDate(a);
  return {
    id: a.id,
    day: date ? formatSlotDate(date, DAY) : "",
    time: timeOf(a),
    doctor: `د. ${a.doctor.profile.fullName}`,
    specialty: a.doctor.specialty,
    services: (a.items ?? []).map((i) => i.serviceName).join("، "),
    branch: a.branch?.name ?? null,
    status: APPOINTMENT_STATUS_LABELS[a.status],
    canCancel: a.status === "PENDING" || a.status === "CONFIRMED",
    href: `/appointments/${a.id}`,
  };
}

export const recordView = (r: TreatmentRecordView): RecordView => ({
  id: r.id,
  day: formatSlotDate(r.visitDate, { ...DAY, year: "numeric" }),
  doctor: `د. ${r.doctorName}`,
  diagnosis: r.diagnosis,
  complaint: r.chiefComplaint,
  notes: r.clinicalNotes,
  procedures: r.procedures.map((p) =>
    [`${PROCEDURE_KIND_LABELS[p.kind]}: ${p.name}`, p.note].filter(Boolean).join("، ")
  ),
  medicines: r.prescriptions.map((p) => ({
    name: p.drugName,
    how: [
      p.dose,
      p.frequency,
      p.durationDays && `لمدة ${figure(p.durationDays)} يوم`,
      p.instructions,
    ]
      .filter(Boolean)
      .join("، "),
  })),
  followUp: r.followUpDate ? formatSlotDate(r.followUpDate, DAY) : null,
});

export const packageView = (
  p: PatientPackageView,
  names: Parameters<typeof creditLineText>[1]
): PackageView => ({
  id: p.id,
  name: p.name,
  active: p.status === "ACTIVE",
  state:
    p.status === "ACTIVE"
      ? `صالحة حتى ${formatSlotDate(p.expiresOn, { day: "numeric", month: "long", year: "numeric" })}`
      : PATIENT_PACKAGE_STATUS_LABEL[p.status],
  unpaid: p.status === "ACTIVE" && p.paymentStatus === "UNPAID",
  branch: p.branchName,
  credits: p.balances.map((b) => ({
    id: b.id,
    name: [
      b.creditType === "SESSIONS" ? "الجلسات" : "الوحدات",
      // The same text staff see, without its amount: that is shown beside it.
      ...creditLineText({ ...b, quantity: b.total }, names)
        .split(" · ")
        .slice(1),
    ].join("، "),
    left: b.available,
    total: b.total,
  })),
});

/** For drawing the page in the studio. */
export const SAMPLE_ACCOUNT: AccountView = {
  upcoming: [
    {
      id: "1",
      day: "الأحد ٢٠ ديسمبر",
      time: "٦:٣٠ م",
      doctor: "د. سارة محمود",
      specialty: "الأسنان",
      services: "تنظيف وتلميع",
      branch: "المعادي",
      status: "مؤكد",
      canCancel: true,
      href: "#",
    },
    {
      id: "2",
      day: "الثلاثاء ٥ يناير",
      time: "دورك رقم ٤",
      doctor: "د. كريم فتحي",
      specialty: "الجلدية",
      services: "جلسة ليزر",
      branch: "المعادي",
      status: "قيد الانتظار",
      canCancel: true,
      href: "#",
    },
  ],
  past: {
    hasMore: false,
    items: [
      {
        id: "3",
        day: "الإثنين ٩ نوفمبر",
        time: "٧:٠٠ م",
        doctor: "د. سارة محمود",
        specialty: "الأسنان",
        services: "كشف أسنان",
        branch: "المعادي",
        status: "مكتمل",
        canCancel: false,
        href: "#",
      },
    ],
  },
  records: {
    hasMore: false,
    items: [
      {
        id: "4",
        day: "الإثنين ٩ نوفمبر",
        doctor: "د. سارة محمود",
        diagnosis: "التهاب بسيط في اللثة",
        complaint: "نزيف عند غسل الأسنان",
        notes: null,
        procedures: ["كشف / فحص: فحص اللثة"],
        medicines: [{ name: "غسول فم", how: "مرتين يوميًا، لمدة ٧ أيام" }],
        followUp: "الأحد ٢٠ ديسمبر",
      },
    ],
  },
  packages: [
    {
      id: "5",
      name: "باقة الليزر",
      state: "صالحة حتى ٣٠ مايو",
      active: true,
      unpaid: false,
      branch: "المعادي",
      credits: [{ id: "6", name: "الجلسات، كل ليزر", left: 4, total: 6 }],
    },
  ],
};
