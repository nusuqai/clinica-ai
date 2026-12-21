"use client";

import Link from "next/link";
import {
  CalendarClock,
  CalendarSearch,
  ClipboardList,
  FileText,
  MapPin,
  Pill,
  Stethoscope,
  UserPen,
  type LucideIcon,
} from "lucide-react";
import type { TreatmentRecordView } from "@clinica/core/server/services/treatments";
import type { Paginated } from "@clinica/core/lib/pagination";
import { myRecordsPageAction } from "@/server/actions/patient";
import { useLoadMore } from "@/hooks/use-load-more";
import { HistoryFilters, useHistoryFilters } from "./history-filters";
import { InfiniteScroll } from "@/components/ui/infinite-scroll";
import { PROCEDURE_KIND_LABELS } from "@clinica/core/lib/labels";
import { formatSlotDate } from "@clinica/core/lib/slot-time";
import { CARD_FOOTER, CARD_SHELL } from "./landing-ui";
import { HistoryEmpty } from "./history-empty";

// The patient's treatment record on the landing page, as cards — filtered in
// the database by text, doctor and date; the first page is server-rendered and
// the rest load as the patient scrolls. Same content as the staff pages'
// RecordTimeline (complaint, diagnosis, notes, procedures, prescription,
// follow-up), laid out in the landing's card style. Records are
// plain-serializable (Decimal → string, Dates), so they cross as data.
export function RecordsPanel({
  initial,
  doctors,
}: {
  initial: Paginated<TreatmentRecordView>;
  /** Doctors this patient has seen — the doctor filter's options. */
  doctors: { id: string; name: string }[];
}) {
  const filters = useHistoryFilters();
  const { items, hasMore, loading, error, loadMore } = useLoadMore(
    initial,
    (page) => myRecordsPageAction(filters.applied, page),
    filters.key
  );

  return (
    <div>
      {/* Filters only once there's a record to filter. */}
      {initial.total > 0 && (
        <HistoryFilters
          filters={filters}
          doctors={doctors}
          searchPlaceholder="بحث في الشكوى أو التشخيص أو الدواء..."
        />
      )}
      {items.length === 0 && !loading ? (
        <HistoryEmpty
          icon={FileText}
          text={filters.active ? "لا توجد سجلات مطابقة للفلاتر" : "لا يوجد سجل علاجي بعد"}
          hint="يظهر هنا ما تم تشخيصه وإجراؤه في كل زيارة"
        />
      ) : (
        <ul className="grid items-start gap-5 lg:grid-cols-2">
          {items.map((r) => (
            <li key={r.id}>
              <RecordCard record={r} />
            </li>
          ))}
        </ul>
      )}
      <InfiniteScroll onLoadMore={loadMore} hasMore={hasMore} loading={loading} error={error} />
    </div>
  );
}

export function RecordCard({ record }: { record: TreatmentRecordView }) {
  return (
    <article className={`${CARD_SHELL} group`}>
      {/* Header band: date + who */}
      <header className="relative isolate overflow-hidden bg-primary px-5 py-4 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-12 -top-16 -z-10 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgb(var(--brand-accent)/0.32),transparent_70%)] transition-transform duration-500 group-hover:scale-125 motion-reduce:transition-none"
        />
        <div className="flex items-center justify-between gap-3">
          <p className="font-heading text-lg font-bold">
            {formatSlotDate(record.visitDate, { day: "numeric", month: "long", year: "numeric" })}
          </p>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-accent">
            <FileText className="h-[18px] w-[18px]" />
          </span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-xs text-white/70">
          <span className="flex items-center gap-1">
            <Stethoscope className="h-3.5 w-3.5 shrink-0 text-accent" />
            د. {record.doctorName}
            {record.doctorSpecialty ? ` · ${record.doctorSpecialty}` : ""}
          </span>
          {record.branchName && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {record.branchName}
            </span>
          )}
          {record.enteredByName && (
            <span className="flex items-center gap-1" title="أُدخل نيابةً عن الطبيب">
              <UserPen className="h-3.5 w-3.5 shrink-0" />
              أدخله {record.enteredByName}
            </span>
          )}
          {record.revisionCount > 0 && (
            <span className="rounded-full bg-white/10 px-2 py-0.5">
              عُدّل {record.revisionCount === 1 ? "مرة" : `${record.revisionCount} مرات`}
            </span>
          )}
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-4 px-5 py-5">
        {record.diagnosis && (
          <div className="rounded-2xl border-s-4 border-accent bg-accent/[0.07] px-4 py-3">
            <p className="font-sans text-[11px] font-semibold text-text/55">التشخيص</p>
            <p className="mt-1 whitespace-pre-wrap font-heading text-[15px] font-semibold text-heading">
              {record.diagnosis}
            </p>
          </div>
        )}

        {(record.chiefComplaint || record.clinicalNotes) && (
          <div className="grid gap-3 sm:grid-cols-2">
            {record.chiefComplaint && <Field label="الشكوى" value={record.chiefComplaint} />}
            {record.clinicalNotes && <Field label="ملاحظات الطبيب" value={record.clinicalNotes} />}
          </div>
        )}

        {record.procedures.length > 0 && (
          <section>
            <SectionLabel icon={ClipboardList} text="الإجراءات" />
            <ul className="space-y-1.5">
              {record.procedures.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-border bg-background px-3 py-2 font-sans text-sm"
                >
                  <span className="rounded-md bg-primary px-1.5 py-0.5 text-[11px] font-medium text-white">
                    {PROCEDURE_KIND_LABELS[p.kind]}
                  </span>
                  <span className="font-medium text-text">{p.name}</span>
                  {p.note && <span className="text-xs text-text/55">— {p.note}</span>}
                  {p.cost && (
                    <span
                      className="ms-auto font-heading text-xs font-semibold tabular-nums text-heading"
                      dir="ltr"
                    >
                      {p.cost}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {record.prescriptions.length > 0 && (
          <section>
            <SectionLabel icon={Pill} text="الروشتة" />
            <ul className="space-y-1.5">
              {record.prescriptions.map((p) => (
                <li
                  key={p.id}
                  className="flex items-start gap-2.5 rounded-xl border border-border bg-background px-3 py-2 font-sans text-sm"
                >
                  <Pill className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div className="min-w-0">
                    <span className="font-medium text-text">{p.drugName}</span>
                    {/* Dose line — only the parts the doctor filled in. */}
                    {(p.dose || p.frequency || p.durationDays) && (
                      <span className="text-text/55">
                        {" — "}
                        {[p.dose, p.frequency, p.durationDays ? `لمدة ${p.durationDays} يوم` : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                    {p.instructions && (
                      <p className="mt-0.5 text-xs text-text/55">{p.instructions}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {(record.followUpDate || record.appointmentId) && (
        <div className={`${CARD_FOOTER} px-5 py-3`}>
          {record.followUpDate ? (
            <span className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-heading">
              <CalendarClock className="h-4 w-4 text-accent" />
              المتابعة: {formatSlotDate(record.followUpDate)}
            </span>
          ) : (
            <span />
          )}
          {record.appointmentId && (
            <Link
              href={`/appointments/${record.appointmentId}`}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-primary px-3.5 py-2 font-sans text-xs font-semibold text-white transition-colors hover:bg-accent"
            >
              <CalendarSearch className="h-3.5 w-3.5" />
              الموعد المرتبط
            </Link>
          )}
        </div>
      )}
    </article>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-background px-3.5 py-2.5">
      <p className="font-sans text-[11px] font-semibold text-text/55">{label}</p>
      <p className="mt-1 whitespace-pre-wrap font-sans text-sm text-text/90">{value}</p>
    </div>
  );
}

function SectionLabel({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <p className="mb-2 flex items-center gap-1.5 font-sans text-xs font-semibold text-text/55">
      <Icon className="h-3.5 w-3.5 text-accent" />
      {text}
    </p>
  );
}
