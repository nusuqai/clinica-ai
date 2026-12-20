import Link from "next/link";
import {
  Banknote,
  Calendar,
  CalendarPlus,
  CalendarDays,
  Clock,
  FileText,
  ListOrdered,
  MapPin,
  Star,
  StickyNote,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { AppointmentDetailView } from "@/server/services/appointments";
import type { TreatmentRecordView } from "@/server/services/treatments";
import type { AttachmentView } from "@/server/services/attachments";
import { AppointmentStatusBadge } from "@/components/admin/status-badge";
import AppointmentAttachments from "@/components/appointments/appointment-attachments";
import DayTimeEditor from "@/components/appointments/day-time-editor";
import { QueueValue, VisitItems } from "@/components/appointments/appointment-detail";
import { formatSlotDate, formatSlotTime } from "@/lib/slot-time";
import { formatFee } from "@/lib/currency";
import { PageHero } from "./clinic-page-shell";
import { HistoryEmpty } from "./history-empty";
import { RecordCard } from "./records-panel";
import { CARD_SHELL, LANDING_CONTAINER, SUMMARY_BG } from "./landing-ui";

// The patient's read-only page for one appointment, in the clinic site's look.
// Same data as the staff AppointmentDetail (it reuses its service-lines and
// queue pieces); only the layout differs. Patients never edit here.

interface Props {
  /** Where "my visits" and "book" lead on this clinic's host. */
  links: { visits: string; book: string };
  appt: AppointmentDetailView;
  record: TreatmentRecordView | null;
  attachments: AttachmentView[];
}

export function PatientAppointmentView({ appt, record, attachments, links }: Props) {
  const visitDate = appt.slot?.date ?? appt.bookingDate;
  const done = appt.status === "COMPLETED";
  const total = done ? appt.finalTotal : appt.estimatedTotal;
  const timeText = appt.slot
    ? `${formatSlotTime(appt.slot.startTime)} – ${formatSlotTime(appt.slot.endTime)}`
    : appt.dayOnly
      ? (appt.scheduledTime ?? "يحدده فريق العيادة")
      : appt.orderNumber != null
        ? `دور رقم ${appt.orderNumber}`
        : appt.arrivalBased
          ? "حسب أسبقية الحضور"
          : null;

  return (
    <>
      <PageHero
        kicker="تفاصيل الموعد"
        title={
          <>
            موعدك مع <span className="text-accent">د. {appt.doctor.fullName}</span>
          </>
        }
        subtitle={`تم الحجز في ${formatSlotDate(appt.createdAt)}`}
        aside={
          <div className="flex shrink-0 items-center gap-4 rounded-[22px] border border-white/15 bg-white/[0.07] px-5 py-4 backdrop-blur-sm">
            {visitDate ? (
              <div className="flex items-end gap-3">
                <span className="font-heading text-[46px] font-bold tabular-nums leading-none">
                  {formatSlotDate(visitDate, { day: "numeric" })}
                </span>
                <span className="pb-1 font-sans text-sm leading-snug text-white/75">
                  {formatSlotDate(visitDate, { weekday: "long" })}
                  <br />
                  {formatSlotDate(visitDate, { month: "long", year: "numeric" })}
                </span>
              </div>
            ) : (
              <CalendarDays className="h-9 w-9 text-accent" />
            )}
            <div className="flex flex-col items-end gap-2 border-s border-white/15 ps-4">
              <AppointmentStatusBadge status={appt.status} />
              {timeText && (
                <span
                  className="font-sans text-xs text-white/75"
                  dir={appt.slot ? "ltr" : undefined}
                >
                  {timeText}
                </span>
              )}
            </div>
          </div>
        }
      />

      <div className={`${LANDING_CONTAINER} relative -mt-14 pb-16`}>
        <div className="grid items-start gap-6 lg:grid-cols-[7fr_5fr]">
          {/* Main column */}
          <div className="flex min-w-0 flex-col gap-6">
            <section className={CARD_SHELL}>
              <CardHeader icon={Calendar} title="بيانات الموعد" />
              <div className="grid gap-3 p-5 sm:grid-cols-2">
                <InfoTile icon={Stethoscope} label="الطبيب">
                  د. {appt.doctor.fullName}
                  {appt.doctor.specialty && (
                    <span className="block text-xs text-text/55">{appt.doctor.specialty}</span>
                  )}
                </InfoTile>
                <InfoTile icon={MapPin} label="الفرع">
                  {appt.branch?.name ?? "—"}
                  {appt.branch?.address && (
                    <span className="block text-xs text-text/55">{appt.branch.address}</span>
                  )}
                </InfoTile>
                <InfoTile icon={Calendar} label="التاريخ">
                  {visitDate ? formatSlotDate(visitDate) : "—"}
                </InfoTile>
                {appt.dayOnly ? (
                  <InfoTile icon={Clock} label="الوقت (يحدده فريق العيادة)">
                    <DayTimeEditor
                      appointmentId={appt.id}
                      initialTime={appt.scheduledTime}
                      initialDate={
                        appt.bookingDate
                          ? new Date(appt.bookingDate).toISOString().slice(0, 10)
                          : null
                      }
                      initialBranchId={appt.branchId}
                      role="ADMIN"
                      editable={false}
                    />
                  </InfoTile>
                ) : appt.slot ? (
                  <InfoTile icon={Clock} label="الوقت">
                    <span dir="ltr">
                      {formatSlotTime(appt.slot.startTime)} – {formatSlotTime(appt.slot.endTime)}
                    </span>
                  </InfoTile>
                ) : (
                  <InfoTile
                    icon={ListOrdered}
                    label={appt.arrivalBased ? "أسبقية الحضور" : "الدور"}
                  >
                    <QueueValue appt={appt} />
                  </InfoTile>
                )}
              </div>

              {appt.items.length > 0 && (
                <div className="px-5 pb-5">
                  <p className="mb-2 flex items-center gap-1.5 font-sans text-xs font-semibold text-text/55">
                    <Banknote className="h-3.5 w-3.5 text-accent" />
                    الخدمات
                  </p>
                  <div className="rounded-2xl border border-border bg-background px-4 py-3 font-sans text-sm text-text">
                    <VisitItems appt={appt} priceEditorRole={null} />
                  </div>
                </div>
              )}

              {(appt.patientNotes || appt.doctorNotes) && (
                <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
                  {appt.patientNotes && <NoteTile label="ملاحظاتي" text={appt.patientNotes} />}
                  {appt.doctorNotes && <NoteTile label="ملاحظات الطبيب" text={appt.doctorNotes} />}
                </div>
              )}

              {appt.cancellationReason && (
                <div className="mx-5 mb-5 rounded-2xl border border-destructive/25 bg-destructive/10 px-4 py-3 font-sans text-sm text-text">
                  <span className="font-semibold text-destructive">سبب الإلغاء: </span>
                  {appt.cancellationReason}
                </div>
              )}
            </section>

            <section>
              <h2 className="mb-3 flex items-center gap-2 font-heading text-lg font-semibold text-heading">
                <FileText className="h-5 w-5 text-accent" />
                السجل العلاجي لهذه الزيارة
              </h2>
              {record ? (
                <RecordCard record={record} />
              ) : (
                <HistoryEmpty
                  icon={FileText}
                  text="لا يوجد سجل علاجي لهذه الزيارة بعد"
                  hint="يضيفه الطبيب بعد إتمام الزيارة"
                />
              )}
            </section>

            <AppointmentAttachments
              appointmentId={appt.id}
              attachments={attachments}
              canManage={false}
            />
          </div>

          {/* Summary column */}
          <aside className="flex flex-col gap-6 lg:sticky lg:top-24">
            <div className="group relative isolate overflow-hidden rounded-[26px] border border-accent/20 bg-primary p-6 text-white shadow-[0_34px_70px_-30px_rgb(var(--brand-primary)/0.6)]">
              {/* eslint-disable-next-line @next/next/no-img-element -- decorative, static asset */}
              <img
                src={SUMMARY_BG}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover opacity-50 mix-blend-luminosity transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(var(--brand-primary)/0.97)_30%,rgb(var(--brand-primary)/0.7)_100%)]"
              />
              <p className="flex items-center gap-2 font-heading text-lg font-semibold">
                <UserRound className="h-5 w-5 text-accent" />
                ملخص الزيارة
              </p>
              <div className="my-4 h-[3px] w-[54px] rounded-full bg-gradient-to-l from-accent/50 to-accent" />
              <dl className="flex flex-col gap-3 font-sans text-sm">
                <SummaryRow label="المريض" value={appt.patient.fullName} />
                <SummaryRow label="الطبيب" value={`د. ${appt.doctor.fullName}`} />
                <SummaryRow
                  label="الخدمات"
                  value={appt.items.length ? `${appt.items.length}` : "—"}
                />
              </dl>
              <div className="mt-5 flex items-end justify-between border-t border-white/15 pt-4">
                <span className="font-sans text-sm text-white/65">
                  {done ? "الإجمالي" : "الإجمالي التقديري"}
                </span>
                <span className="font-heading text-2xl font-bold tabular-nums text-accent">
                  {total != null ? formatFee(total) : "يُحدَّد عند الزيارة"}
                </span>
              </div>
              <div className="mt-6 flex flex-col gap-2.5">
                <Link
                  href={links.visits}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 font-sans text-sm font-semibold text-white transition-opacity hover:opacity-90"
                >
                  <CalendarDays className="h-4 w-4" />
                  كل مواعيدي
                </Link>
                <Link
                  href={links.book}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-3 font-sans text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <CalendarPlus className="h-4 w-4" />
                  احجز موعداً جديداً
                </Link>
              </div>
            </div>

            {appt.feedback && (
              <section className={CARD_SHELL}>
                <CardHeader icon={Star} title="تقييمي" />
                <div className="space-y-2 px-5 py-4">
                  {appt.feedback.rating != null && (
                    <div
                      className="flex items-center gap-1"
                      aria-label={`${appt.feedback.rating} من 5`}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={
                            n <= (appt.feedback!.rating ?? 0)
                              ? "h-5 w-5 fill-accent text-accent"
                              : "h-5 w-5 text-text/20"
                          }
                        />
                      ))}
                    </div>
                  )}
                  {appt.feedback.comment && (
                    <p className="whitespace-pre-wrap font-sans text-sm text-text/85">
                      {appt.feedback.comment}
                    </p>
                  )}
                  <p className="font-sans text-xs text-text/50">
                    {formatSlotDate(appt.feedback.createdAt)}
                  </p>
                </div>
              </section>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}

function CardHeader({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <header className="flex items-center gap-3 border-b border-border px-5 py-4">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <h2 className="font-heading text-base font-semibold text-heading">{title}</h2>
    </header>
  );
}

function InfoTile({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-background px-4 py-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
      <div className="min-w-0 flex-1">
        <p className="font-sans text-[11px] font-semibold text-text/55">{label}</p>
        <div className="mt-0.5 font-sans text-sm font-medium text-text">{children}</div>
      </div>
    </div>
  );
}

function NoteTile({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded-2xl bg-background px-4 py-3">
      <p className="flex items-center gap-1.5 font-sans text-[11px] font-semibold text-text/55">
        <StickyNote className="h-3.5 w-3.5 text-accent" />
        {label}
      </p>
      <p className="mt-1 whitespace-pre-wrap font-sans text-sm text-text/90">{text}</p>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-white/60">{label}</dt>
      <dd className="truncate font-semibold">{value}</dd>
    </div>
  );
}
