"use client";

import Link from "next/link";
import { CalendarCheck, CalendarDays, ChevronLeft, FileText, MapPin, Sparkles } from "lucide-react";
import type { PatientAppointment } from "@clinica/core/server/services/appointments";
import type { Paginated } from "@clinica/core/lib/pagination";
import { myPastVisitsPageAction } from "@/server/actions/patient";
import { useLoadMore } from "@/hooks/use-load-more";
import { HistoryFilters, useHistoryFilters } from "./history-filters";
import { InfiniteScroll } from "@/components/ui/infinite-scroll";
import { AppointmentStatusBadge } from "@/components/admin/status-badge";
import { formatSlotDate, visitDate } from "@clinica/core/lib/slot-time";
import { CARD_FOOTER, CARD_SHELL } from "./landing-ui";
import { HistoryEmpty } from "./history-empty";

export type PastVisit = PatientAppointment & { hasRecord: boolean };

// The patient's completed visits on the clinic home page, as a grid of cards —
// filtered in the database by doctor and date; the first page is
// server-rendered, the rest load as the patient scrolls.
export function PastVisitsList({
  initial,
  doctors,
}: {
  initial: Paginated<PastVisit>;
  /** Doctors this patient has seen — the doctor filter's options. */
  doctors: { id: string; name: string }[];
}) {
  const filters = useHistoryFilters();
  const { items, hasMore, loading, error, loadMore } = useLoadMore(
    initial,
    (page) => myPastVisitsPageAction(filters.applied, page),
    filters.key
  );

  // Nothing at all yet — no point offering filters.
  if (initial.total === 0) {
    return <HistoryEmpty icon={CalendarDays} text="لا توجد زيارات مكتملة بعد" />;
  }

  return (
    <div>
      <HistoryFilters filters={filters} doctors={doctors} />
      {items.length === 0 && !loading && (
        <HistoryEmpty icon={CalendarDays} text="لا توجد زيارات مطابقة للفلاتر" />
      )}
      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((appt) => (
          <li key={appt.id}>
            <VisitCard appt={appt} />
          </li>
        ))}
        <InfiniteScroll
          as="li"
          className="col-span-full"
          onLoadMore={loadMore}
          hasMore={hasMore}
          loading={loading}
          error={error}
        />
      </ul>
    </div>
  );
}

function VisitCard({ appt }: { appt: PastVisit }) {
  const date = visitDate(appt);
  const name = appt.doctor.profile.fullName;

  return (
    <article className={`${CARD_SHELL} group`}>
      {/* Date band */}
      <div className="relative isolate overflow-hidden bg-primary px-5 pb-4 pt-4 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-12 -top-16 -z-10 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgb(var(--brand-accent)/0.32),transparent_70%)] transition-transform duration-500 group-hover:scale-125 motion-reduce:transition-none"
        />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-end gap-3">
            {date ? (
              <>
                <span className="font-heading text-[40px] font-bold tabular-nums leading-none">
                  {formatSlotDate(date, { day: "numeric" })}
                </span>
                <span className="pb-0.5 font-sans text-xs leading-snug text-white/75">
                  {formatSlotDate(date, { weekday: "long" })}
                  <br />
                  {formatSlotDate(date, { month: "long", year: "numeric" })}
                </span>
              </>
            ) : (
              <CalendarDays className="h-8 w-8 text-accent" />
            )}
          </div>
          <AppointmentStatusBadge status={appt.status} />
        </div>
      </div>

      {/* Doctor + visit */}
      <div className="flex flex-1 flex-col gap-3 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/[0.07] font-heading text-base font-bold text-heading ring-2 ring-accent/30">
            {name.trim().charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="truncate font-heading text-base font-semibold text-heading">د. {name}</p>
            {appt.doctor.specialty && (
              <p className="truncate font-sans text-xs text-text/55">{appt.doctor.specialty}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5 font-sans text-[13px] text-text/65">
          {appt.items && appt.items.length > 0 && (
            <p className="flex items-start gap-2 text-text">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              {appt.items.map((i) => i.serviceName).join("، ")}
            </p>
          )}
          {appt.branch && (
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-text/40" />
              {appt.branch.name}
            </p>
          )}
        </div>
      </div>

      <div className={`${CARD_FOOTER} px-5 py-3`}>
        {appt.hasRecord ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-2.5 py-1 font-sans text-[11px] font-semibold text-heading">
            <FileText className="h-3.5 w-3.5 text-accent" />
            له سجل علاجي
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-sans text-[11px] text-text/50">
            <CalendarCheck className="h-3.5 w-3.5" />
            زيارة مكتملة
          </span>
        )}
        <Link
          href={`/appointments/${appt.id}`}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-primary px-3.5 py-2 font-sans text-xs font-semibold text-white transition-colors hover:bg-accent"
        >
          التفاصيل
          <ChevronLeft className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
