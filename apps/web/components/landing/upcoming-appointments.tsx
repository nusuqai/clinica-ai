"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  Clock,
  Hash,
  MapPin,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import type { PatientAppointment } from "@clinica/core/server/services/appointments";
import { AppointmentStatusBadge } from "@/components/admin/status-badge";
import { CancelAppointmentButton } from "@/components/dashboard/cancel-appointment-button";
import { Button } from "@/components/ui/button";
import { formatSlotDate, formatSlotTime, visitDate } from "@clinica/core/lib/slot-time";
import { CardDeck } from "./card-deck";
import { SummaryCard } from "./summary-card";
import { describeWhen } from "./appointment-when";
import { CARD_FOOTER, CARD_SHELL, SHOWCASE_GRID, SUMMARY_BG, pad2 } from "./landing-ui";

interface UpcomingAppointmentsProps {
  clinicName: string;
  /** Upcoming bookings, nearest first. */
  appointments: PatientAppointment[];
  stats: { upcoming: number; completed: number; total: number };
  recordCount: number;
}

/**
 * The patient's upcoming bookings as a card deck (nearest first), beside the
 * dark summary card: counts, the next visit, and which booking is in front.
 */
export function UpcomingAppointments({
  clinicName,
  appointments,
  stats,
  recordCount,
}: UpcomingAppointmentsProps) {
  const [idx, setIdx] = useState(0);
  const current = Math.min(idx, Math.max(appointments.length - 1, 0));
  const next = appointments[0];

  return (
    <div className={SHOWCASE_GRID}>
      {appointments.length === 0 ? (
        <EmptyCard />
      ) : (
        <CardDeck
          items={appointments}
          index={current}
          onIndexChange={setIdx}
          getKey={(a) => a.id}
          renderCard={(appt, i, interactive) => (
            <AppointmentCard appt={appt} position={i} isNext={i === 0} interactive={interactive} />
          )}
          label="مواعيدي القادمة"
        />
      )}
      <SummaryCard
        image={SUMMARY_BG}
        icon={CalendarDays}
        chip={`حجوزاتي في ${clinicName}`}
        countLabel={`${stats.total} موعد`}
        title={
          stats.upcoming === 0
            ? "لا توجد مواعيد قادمة"
            : stats.upcoming === 1
              ? "لديك موعد قادم"
              : `لديك ${stats.upcoming} مواعيد قادمة`
        }
        description={
          next ? `أقرب موعد: ${describeWhen(next)}` : "اختر طبيبك واحجز الوقت المناسب لك في ثوانٍ."
        }
        stats={[
          { value: String(stats.upcoming), label: "قادمة" },
          { value: String(stats.completed), label: "مكتملة" },
          { value: String(recordCount), label: "سجلات علاجية" },
        ]}
        current={
          appointments[current]
            ? {
                label: "الموعد المعروض حالياً",
                name: `د. ${appointments[current].doctor.profile.fullName}`,
                index: current,
                total: appointments.length,
              }
            : null
        }
      />
    </div>
  );
}

// ─── Pieces ───────────────────────────────────────────────────────────────────

function AppointmentCard({
  appt,
  position,
  isNext,
  interactive,
}: {
  appt: PatientAppointment;
  position: number;
  isNext: boolean;
  /** False for the peeking cards behind the front one. */
  interactive: boolean;
}) {
  const date = visitDate(appt);

  return (
    <article className={CARD_SHELL}>
      {/* Date band */}
      <div className="relative isolate overflow-hidden bg-primary px-[22px] pb-5 pt-[18px] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 -top-16 -z-10 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgb(var(--brand-accent)/0.35),transparent_70%)]"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-heading text-[11px] font-bold tabular-nums">
            {pad2(position + 1)}
          </span>
          <div className="flex items-center gap-1.5">
            {isNext && (
              <span className="rounded-full bg-accent px-2.5 py-0.5 font-sans text-[11px] font-semibold text-white">
                الأقرب
              </span>
            )}
            <AppointmentStatusBadge status={appt.status} />
          </div>
        </div>

        <div className="mt-4 flex items-end gap-3.5">
          {date ? (
            <>
              <span className="font-heading text-[46px] font-bold tabular-nums leading-none">
                {formatSlotDate(date, { day: "numeric" })}
              </span>
              <span className="pb-1 font-sans text-sm leading-snug text-white/75">
                {formatSlotDate(date, { weekday: "long" })}
                <br />
                {formatSlotDate(date, { month: "long", year: "numeric" })}
              </span>
            </>
          ) : (
            <span className="flex items-center gap-2 font-sans text-sm text-white/80">
              <CalendarDays className="h-5 w-5 text-accent" />
              سيتم تحديد اليوم
            </span>
          )}
        </div>
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col gap-3 px-[22px] py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/[0.07] text-heading">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-heading text-[17px] font-semibold text-heading">
              د. {appt.doctor.profile.fullName}
            </p>
            {appt.doctor.specialty && (
              <p className="truncate font-sans text-xs text-text/55">{appt.doctor.specialty}</p>
            )}
          </div>
        </div>

        <div className="space-y-2 font-sans text-sm text-text/65">
          {appt.items && appt.items.length > 0 && (
            <p className="flex items-start gap-2 text-text">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <span>
                {appt.items.map((i) => i.serviceName).join("، ")}
                {appt.items.some((i) => i.patientPackageId) && (
                  <span className="text-xs text-accent"> · من الباقة</span>
                )}
              </span>
            </p>
          )}
          {appt.slot ? (
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-text/40" />
              <span dir="ltr">
                {formatSlotTime(appt.slot.startTime)} – {formatSlotTime(appt.slot.endTime)}
              </span>
            </p>
          ) : appt.orderNumber != null ? (
            <>
              <p className="flex items-center gap-2 text-text">
                <Hash className="h-4 w-4 shrink-0 text-text/40" />
                دورك رقم <span className="font-bold">{appt.orderNumber}</span>
                {appt.expectedTime && (
                  <span className="text-text/55">· متوقع ~{appt.expectedTime}</span>
                )}
              </p>
              {/* Live queue position — only when the clinic tracks "now serving". */}
              {appt.currentOrder != null && (
                <p className="flex items-center gap-2 rounded-lg bg-accent/10 px-2.5 py-1.5 text-xs text-heading">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent motion-reduce:animate-none" />
                  يُخدم الآن: رقم {appt.currentOrder}
                  {appt.estimatedWaitMin != null && ` · انتظار ~${appt.estimatedWaitMin} دقيقة`}
                </p>
              )}
            </>
          ) : appt.dayOnly ? (
            // Day-only booking: the clinic team calls to agree the exact time.
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-text/40" />
              {appt.scheduledTime ? (
                <span dir="ltr">{appt.scheduledTime}</span>
              ) : (
                "سيتواصل معك فريق العيادة لتحديد الوقت المناسب"
              )}
            </p>
          ) : appt.arrivalBased ? (
            // Arrival-priority reservation not yet checked in — no number yet.
            <p className="flex items-center gap-2">
              <Hash className="h-4 w-4 shrink-0 text-text/40" />
              أسبقية الحضور — يُحدَّد رقم دورك عند وصولك للعيادة
            </p>
          ) : null}
          {appt.branch && (
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-text/40" />
              {appt.branch.name}
            </p>
          )}
        </div>
      </div>

      <div className={CARD_FOOTER}>
        {interactive ? (
          <CancelAppointmentButton appointmentId={appt.id} status={appt.status} />
        ) : (
          <span />
        )}
        <Link
          href={`/appointments/${appt.id}`}
          tabIndex={interactive ? undefined : -1}
          className="inline-flex items-center gap-1 rounded-xl bg-primary px-4 py-2.5 font-sans text-[13px] font-semibold text-white transition-colors hover:bg-accent"
        >
          التفاصيل
          <ChevronLeft className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

function EmptyCard() {
  return (
    <div className="relative mx-auto flex w-full max-w-[430px] flex-col items-center gap-3 overflow-hidden rounded-[20px] border border-dashed border-accent/40 bg-surface px-6 py-14 text-center shadow-[0_28px_60px_-28px_rgb(var(--brand-primary)/0.28)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 -top-24 h-48 rounded-full bg-[radial-gradient(circle,rgb(var(--brand-accent)/0.18),transparent_70%)]"
      />
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-white shadow-[0_14px_30px_-12px_rgb(var(--brand-primary)/0.6)]">
        <CalendarDays className="h-7 w-7" />
      </div>
      <p className="relative mt-2 font-heading text-xl font-semibold text-heading">
        لا توجد مواعيد قادمة
      </p>
      <p className="relative max-w-xs font-sans text-sm leading-relaxed text-text/60">
        اختر طبيبك واحجز الوقت المناسب لك في ثوانٍ.
      </p>
      <Button
        asChild
        className="relative mt-2 h-auto gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold hover:bg-accent"
      >
        <a href="#book">
          <CalendarPlus className="h-4 w-4" />
          احجز موعدك الآن
        </a>
      </Button>
    </div>
  );
}
