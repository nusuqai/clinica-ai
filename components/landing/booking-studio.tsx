"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CalendarCheck, Check, ChevronLeft, UserRound } from "lucide-react";
import type { Paginated } from "@/lib/pagination";
import { publicDoctorsPageAction } from "@/server/actions/patient";
import { useLoadMore } from "@/hooks/use-load-more";
import { practitionerName } from "@/lib/doctor-title";
import { formatFee } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ClinicLogo } from "@/components/general/clinic-logo";
import { BookAppointmentModal, type BookingProgress } from "./book-appointment-modal";
import { BAND_WHITE, LANDING_CONTAINER, SUMMARY_BG, SectionIntro, doctorPhoto } from "./landing-ui";
import type { PublicDoctor } from "./doctors-client";

/** A doctor as the booking section needs it. */
export interface StudioDoctor {
  id: string;
  /** Raw full name — what the booking flow shows and books with. */
  name: string;
  /** Name with the title prefix, for cards and the summary. */
  displayName: string;
  specialty: string;
  services: string[];
  completed?: number;
  /** Own avatar or a placeholder portrait by sex; null shows initials. */
  photo?: string | null;
}

export function toStudioDoctor(d: PublicDoctor): StudioDoctor {
  return {
    id: d.id,
    name: d.profile.fullName,
    displayName: practitionerName(d.profile.fullName, d.title),
    specialty: d.specialty,
    services: d.services,
    completed: d._count.appointments,
    photo: doctorPhoto(d.sex, d.profile.avatarUrl),
  };
}

interface StudioState {
  doctor: StudioDoctor | null;
  serviceIds: string[];
  /** Bumped on every new booking, so the flow starts fresh. */
  run: number;
}

interface StudioContextValue extends StudioState {
  /** The clinic's name and logo — shown on doctor cards that have no photo. */
  clinic: { name: string; logoUrl: string | null };
  /** Pick a doctor (and optionally services) and bring the booking section into view. */
  startBooking: (doctor: StudioDoctor, serviceIds?: string[]) => void;
  /** Back to step 1 (choose a doctor). */
  reset: () => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function useBookingStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useBookingStudio must be used inside BookingStudioProvider");
  return ctx;
}

function scrollToBooking() {
  requestAnimationFrame(() =>
    document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" })
  );
}

/** Shares the booking section's state with the doctor / service cards above it. */
export function BookingStudioProvider({
  children,
  initialDoctor = null,
  clinic,
}: {
  children: ReactNode;
  clinic: { name: string; logoUrl: string | null };
  /** Solo clinic: its one doctor, preselected. */
  initialDoctor?: StudioDoctor | null;
}) {
  const [state, setState] = useState<StudioState>({
    doctor: initialDoctor,
    serviceIds: [],
    run: 0,
  });
  const startBooking = useCallback((doctor: StudioDoctor, serviceIds: string[] = []) => {
    setState((s) => ({ doctor, serviceIds, run: s.run + 1 }));
    scrollToBooking();
  }, []);
  const reset = useCallback(
    () =>
      setState((s) => ({
        doctor: initialDoctor,
        serviceIds: [],
        run: s.run + 1,
      })),
    [initialDoctor]
  );
  return (
    <StudioContext.Provider value={{ ...state, clinic, startBooking, reset }}>
      {children}
    </StudioContext.Provider>
  );
}

const STEPS = ["اختر الطبيب", "الخدمة والموعد", "التأكيد"];

interface SectionProps {
  /** Section number in the legacy landing's sequence. */
  index?: number;
  /**
   * Render only the booking steps, with no section band, container or heading.
   * Used by clinic websites (components/site), which supply their own.
   */
  bare?: boolean;
  /** First page of doctors (center clinics); null on a solo clinic. */
  initialDoctors: Paginated<PublicDoctor> | null;
  isAuthenticated: boolean;
  isPatient: boolean;
  appointmentsHref?: string;
  loginHref?: string;
  registerHref?: string;
}

/**
 * The inline booking section (#book): 1) choose a doctor, 2) services + day /
 * time, 3) confirm — the same booking flow as the dialog, rendered in place,
 * with a live summary card beside it.
 */
export function BookingStudioSection({
  index,
  bare = false,
  initialDoctors,
  isAuthenticated,
  isPatient,
  appointmentsHref,
  loginHref,
  registerHref,
}: SectionProps) {
  const { doctor, serviceIds, run, startBooking, reset } = useBookingStudio();
  const [progress, setProgress] = useState<BookingProgress | null>(null);
  const solo = initialDoctors === null;

  const uiStep = !doctor ? 0 : progress && (progress.step === 2 || progress.success) ? 2 : 1;
  const Outer = bare ? "div" : "section";

  return (
    <Outer id={bare ? undefined : "book"} className={bare ? undefined : BAND_WHITE}>
      <MotionConfig reducedMotion="user">
        <div className={bare ? undefined : LANDING_CONTAINER}>
          {!bare && (
            <SectionIntro
              index={index}
              kicker="الحجز الإلكتروني"
              title="احجز موعدك في 3 خطوات"
              description={
                solo
                  ? "اختر الخدمة ثم اليوم والوقت المناسبين لك، وأكّد موعدك مباشرة."
                  : "اختر الطبيب ثم الخدمة، وحدد اليوم والوقت لتأكيد موعدك مباشرة."
              }
            />
          )}

          {/* Steps bar */}
          <ol className="mb-8 grid grid-cols-3 gap-1.5 rounded-2xl border border-border bg-background p-1.5">
            {STEPS.map((label, i) => {
              const active = i === uiStep;
              const done = i < uiStep;
              const canGoBack = i === 0 && done && !solo;
              return (
                <li key={label}>
                  <button
                    type="button"
                    disabled={!canGoBack}
                    onClick={() => {
                      setProgress(null);
                      reset();
                    }}
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      "flex w-full items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 font-sans text-xs font-semibold transition-colors sm:text-[13px]",
                      active
                        ? "border-primary bg-primary text-white"
                        : done
                          ? "border-accent/40 bg-surface text-heading"
                          : "border-border bg-surface text-text/50",
                      canGoBack && "hover:border-accent"
                    )}
                  >
                    {done && <Check className="h-3.5 w-3.5 text-accent" />}
                    <span className="tabular-nums">{i + 1}.</span>
                    <span className="truncate">{label}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
            {/* Main column */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={doctor ? `flow-${run}` : "pick"}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="min-w-0"
              >
                {!doctor && initialDoctors ? (
                  <DoctorPicker
                    initial={initialDoctors}
                    onPick={(d) => {
                      setProgress(null);
                      startBooking(d);
                    }}
                  />
                ) : doctor ? (
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-heading text-xl font-semibold text-heading">
                        {uiStep === 2 ? "3. التأكيد" : "2. الخدمة والموعد"}
                      </h3>
                      {!solo && (
                        <button
                          type="button"
                          onClick={() => {
                            setProgress(null);
                            reset();
                          }}
                          className="font-sans text-sm font-medium text-accent hover:underline"
                        >
                          تغيير الطبيب
                        </button>
                      )}
                    </div>
                    <BookAppointmentModal
                      key={`${doctor.id}-${run}`}
                      inline
                      doctor={{ id: doctor.id, name: doctor.name, specialty: doctor.specialty }}
                      initialServiceIds={serviceIds}
                      isAuthenticated={isAuthenticated}
                      isPatient={isPatient}
                      appointmentsHref={appointmentsHref}
                      loginHref={loginHref}
                      registerHref={registerHref}
                      onProgress={setProgress}
                      onClose={() => {
                        setProgress(null);
                        reset();
                      }}
                    />
                  </div>
                ) : (
                  <div className="rounded-[18px] border border-dashed border-border bg-background py-16 text-center font-sans text-text/50">
                    الحجز غير متاح حالياً، يرجى المحاولة لاحقاً.
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Summary */}
            <BookingSummary doctor={doctor} progress={progress} />
          </div>
        </div>
      </MotionConfig>
    </Outer>
  );
}

/** Step 1: the clinic's doctors as compact selectable cards. */
function DoctorPicker({
  initial,
  onPick,
}: {
  initial: Paginated<PublicDoctor>;
  onPick: (doctor: StudioDoctor) => void;
}) {
  const { items, hasMore, loading, loadMore } = useLoadMore(initial, (page) =>
    publicDoctorsPageAction({}, page)
  );
  const { clinic } = useBookingStudio();
  if (items.length === 0)
    return (
      <div className="rounded-[18px] border border-dashed border-border bg-background py-16 text-center font-sans text-text/50">
        الحجز غير متاح حالياً، يرجى المحاولة لاحقاً.
      </div>
    );
  return (
    <div className="flex flex-col gap-4">
      <h3 className="font-heading text-xl font-semibold text-heading">1. اختر الطبيب المناسب لك</h3>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((d) => {
          const sd = toStudioDoctor(d);
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onPick(sd)}
              className="group flex flex-col overflow-hidden rounded-[18px] border border-border bg-surface text-start shadow-[0_8px_24px_-18px_rgb(var(--brand-primary)/0.18)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-[0_20px_40px_-20px_rgb(var(--brand-primary)/0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              <div className="relative flex h-40 items-center justify-center overflow-hidden bg-primary">
                {sd.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- avatars live on external storage
                  <img
                    src={sd.photo}
                    alt={sd.displayName}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
                  />
                ) : (
                  <>
                    <div
                      aria-hidden="true"
                      className="absolute h-28 w-28 rounded-full border border-white/10"
                    />
                    <ClinicLogo
                      src={clinic.logoUrl}
                      name={clinic.name}
                      className="relative mb-8 h-14 w-14 rounded-2xl bg-surface ring-4 ring-white/10"
                      fallbackClassName="rounded-2xl"
                    />
                  </>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-primary/95 via-primary/65 to-transparent px-4 pb-2.5 pt-10">
                  <p className="truncate font-heading text-base font-semibold text-white">
                    {sd.displayName}
                  </p>
                  <p className="truncate font-sans text-[11px] text-accent">{sd.specialty}</p>
                </div>
              </div>
              <div className="flex flex-1 flex-col px-4 pb-3 pt-3">
                <p className="line-clamp-3 min-h-[3.6em] font-sans text-xs leading-relaxed text-text/60">
                  {sd.services.join(" · ") || "—"}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                  <span className="font-heading text-[11px] font-semibold tabular-nums text-accent">
                    {sd.completed ?? 0} موعد مكتمل
                  </span>
                  <span className="flex items-center gap-0.5 font-sans text-xs font-semibold text-heading group-hover:text-accent">
                    اختيار
                    <ChevronLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
      {hasMore && (
        <Button
          variant="outline"
          onClick={loadMore}
          loading={loading}
          className="mx-auto rounded-full px-6"
        >
          عرض المزيد من الأطباء
        </Button>
      )}
    </div>
  );
}

/** The dark "ملخص حجزك" card: doctor, services, date / time, total. */
function BookingSummary({
  doctor,
  progress,
}: {
  doctor: StudioDoctor | null;
  progress: BookingProgress | null;
}) {
  const { clinic } = useBookingStudio();
  const rows = [
    { label: "الخدمة", value: progress?.services.length ? progress.services.join("، ") : null },
    {
      label: "الموعد",
      value: progress?.date ? [progress.date, progress.time].filter(Boolean).join(" · ") : null,
    },
  ];
  return (
    <aside className="group relative isolate overflow-hidden rounded-[22px] border border-accent/20 bg-primary p-6 text-white shadow-[0_34px_70px_-30px_rgb(var(--brand-primary)/0.6),0_14px_34px_-18px_rgb(var(--brand-accent)/0.3)] lg:sticky lg:top-24">
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative, static asset */}
      <img
        src={SUMMARY_BG}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute inset-0 -z-30 h-full w-full object-cover opacity-50 mix-blend-luminosity transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20 bg-[linear-gradient(to_top,rgb(var(--brand-primary)/0.97)_30%,rgb(var(--brand-primary)/0.75)_65%,rgb(var(--brand-primary)/0.4)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-16 -top-24 -z-10 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgb(var(--brand-accent)/0.3),transparent_68%)] blur-md"
      />
      <h3 className="flex items-center gap-2 font-heading text-lg font-semibold">
        <CalendarCheck className="h-5 w-5 text-accent" />
        ملخص حجزك
      </h3>
      <div className="my-4 h-px bg-white/10" />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={doctor?.id ?? "none"}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22 }}
          className="rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-4 text-center"
        >
          {doctor ? (
            <div className="flex flex-col items-center">
              {doctor.photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- avatars live on external storage
                <img
                  src={doctor.photo}
                  alt=""
                  className="mb-3 h-16 w-16 rounded-2xl object-cover object-top ring-2 ring-accent/40"
                />
              ) : (
                <ClinicLogo
                  src={clinic.logoUrl}
                  name={clinic.name}
                  className="mb-3 h-16 w-16 rounded-2xl bg-surface ring-2 ring-accent/40"
                  fallbackClassName="rounded-2xl"
                />
              )}
              <p className="font-heading text-base font-semibold">{doctor.displayName}</p>
              <p className="mt-0.5 font-sans text-xs text-accent">{doctor.specialty}</p>
            </div>
          ) : (
            <p className="flex items-center justify-center gap-2 font-sans text-sm text-white/60">
              <UserRound className="h-4 w-4" />
              لم يتم اختيار الطبيب بعد
            </p>
          )}
        </motion.div>
      </AnimatePresence>

      <dl className="mt-5 flex flex-col gap-3">
        {rows.map((r) => (
          <div key={r.label} className="flex items-start justify-between gap-4">
            <dt className="shrink-0 font-sans text-sm text-white/60">{r.label}:</dt>
            <dd
              className={cn(
                "text-end font-sans text-sm",
                r.value ? "font-semibold text-white" : "text-white/40"
              )}
            >
              {r.value ?? "—"}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
        <span className="font-sans text-sm text-white/60">الإجمالي:</span>
        <span className="font-heading text-lg font-bold tabular-nums text-accent">
          {progress?.total != null ? formatFee(progress.total) : "يُحدَّد عند التأكيد"}
        </span>
      </div>
      {progress?.success && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 font-sans text-xs text-white/85">
          <Check className="h-4 w-4 text-accent" />
          تم إرسال الحجز — في انتظار تأكيد العيادة
        </p>
      )}
    </aside>
  );
}
