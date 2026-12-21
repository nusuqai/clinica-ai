"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import {
  X,
  Clock,
  CheckCircle,
  AlertCircle,
  LogIn,
  Users,
  ClipboardList,
  CalendarDays,
  Check,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import {
  bookAppointmentAction,
  bookOrderAppointmentAction,
  getAvailableDaysAction,
  getAvailableSlotsAction,
  getOrderBookingInfoAction,
  myHealthProfileStatusAction,
  saveMyHealthAnswersAction,
} from "@/server/actions/patient";
import {
  formValuesToAnswers,
  missingRequired,
  toFormValues,
  type HealthQuestionView,
} from "@clinica/core/lib/health-profile";
import HealthQuestionsForm from "@/components/health-profile/health-questions-form";
import { formatSlotDate, formatSlotTime } from "@clinica/core/lib/slot-time";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatFee } from "@clinica/core/lib/currency";
import { Input } from "@/components/ui/input";
import { DAY_ONLY_PATIENT_NOTE_AR } from "@clinica/core/lib/availability/modes";
import {
  getBookableServicesAction,
  previewBookingAction,
  type BookableService,
  type PreviewLine,
} from "@/server/actions/booking";
import { decidedAtVisitText, durationText, servicePriceText } from "@clinica/core/lib/catalog";
import type { PricingType } from "@prisma/client";

interface Doctor {
  id: string;
  name: string;
  specialty: string;
}

/** A booked service line as sent to the booking actions. */
export interface BookingItem {
  serviceId: string;
  quantity: number | null;
  patientPackageId: string | null;
}

const UNIT_PRICING = new Set(["PER_UNIT", "TIERED"]);

interface Slot {
  id: string;
  startTime: string;
  endTime: string;
}

type Mode = "SLOT_BASED" | "ORDER_BASED" | "ARRIVAL_BASED" | "DAY_ONLY";

interface AvailableDay {
  date: string;
  mode: Mode;
}

interface OrderInfo {
  // "order" = number handed out now; "arrival" = number handed out at check-in;
  // "day" = the day only — the clinic team calls to set the exact time.
  mode: "order" | "arrival" | "day";
  available: boolean;
  remaining: number | null;
  nextOrderNumber: number;
  currentOrder: number | null;
  estimatedDurationMin: number | null;
  expectedTime: string | null;
}

/** Per-day payload, loaded lazily when a day is opened and cached in state. */
type DayData = { kind: "slots"; slots: Slot[] } | { kind: "queue"; info: OrderInfo };

/** What the patient has chosen to book, carried into the confirm step. */
export type Selection =
  | { mode: "SLOT_BASED"; date: string; slot: Slot }
  | {
      mode: "ORDER_BASED";
      date: string;
      info: OrderInfo;
      /** Day-only, booked by staff: the time already agreed with the patient. */
      scheduledTime?: string;
    };

interface Props {
  doctor: Doctor;
  isAuthenticated: boolean;
  isPatient: boolean;
  onClose: () => void;
  /** Where the "view my appointments" success link points. */
  appointmentsHref?: string;
  /** Auth links for the "sign in to continue" state (clinic-scoped when set). */
  loginHref?: string;
  registerHref?: string;
  /**
   * Booking on someone else's behalf (the admin board): replaces the patient's
   * own booking actions. When set, the auth gate is skipped.
   */
  onBook?: (selection: Selection, notes: string, items: BookingItem[]) => Promise<BookResult>;
  /** Who is being booked for — shown in the summary when booking on their behalf. */
  patientName?: string;
  /** Staff booking for an existing patient: their packages can pay lines. */
  patientId?: string;
  /** Services picked before opening (e.g. from the landing catalog). */
  initialServiceIds?: string[];
  /**
   * Render the flow in place (the landing page's booking section) instead of a
   * dialog. Same steps and actions; the doctor header is left to the host.
   */
  inline?: boolean;
  /** Reports where the flow is, for a summary shown beside the inline flow. */
  onProgress?: (progress: BookingProgress) => void;
}

/** Snapshot of the flow for a host-side summary (see `onProgress`). */
export interface BookingProgress {
  step: 0 | 1 | 2;
  success: boolean;
  /** Names of the chosen services. */
  services: string[];
  /** Chosen date (formatted), or null before a day is picked. */
  date: string | null;
  /** Chosen time / queue label, or null. */
  time: string | null;
  /** Estimated total once priced on the confirm step. */
  total: number | null;
}

export interface BookResult {
  ok: boolean;
  error?: string;
  mode?: "order" | "arrival" | "day";
  orderNumber?: number | null;
}

function formatTime(iso: string) {
  return formatSlotTime(iso, { hour: "2-digit", minute: "2-digit", hour12: true });
}

/** Estimated wait for the joining patient, or null when it can't be computed. */
function queueWait(info: OrderInfo): number | null {
  if (info.estimatedDurationMin == null || info.currentOrder == null) return null;
  return Math.max(0, info.nextOrderNumber - info.currentOrder) * info.estimatedDurationMin;
}

export function BookAppointmentModal({
  doctor,
  isAuthenticated,
  isPatient,
  onClose,
  appointmentsHref = "/",
  loginHref = "/login",
  registerHref = "/register",
  onBook,
  patientName,
  patientId,
  initialServiceIds,
  inline = false,
  onProgress,
}: Props) {
  const onBehalf = !!onBook;
  const needsAuth = !onBehalf && (!isAuthenticated || !isPatient);
  // 0 = choose services, 1 = day / time, 2 = confirm.
  const [step, setStep] = useState<0 | 1 | 2>(0);

  // ── Services ──
  const [services, setServices] = useState<BookableService[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [chosen, setChosen] = useState<Record<string, string>>({}); // serviceId → quantity text
  const chosenIds = Object.keys(chosen);
  const [packageFor, setPackageFor] = useState<Record<string, string>>({}); // serviceId → patientPackageId
  const [preview, setPreview] = useState<{
    lines: PreviewLine[];
    estimatedTotal: number | null;
    totalDurationMin: number;
  } | null>(null);
  const [previewError, setPreviewError] = useState("");

  useEffect(() => {
    if (needsAuth) return;
    let cancelled = false;
    getBookableServicesAction(doctor.id)
      .then((list) => {
        if (cancelled) return;
        setServices(list);
        // Preselected (landing catalog) or a single plain service → skip the step.
        const pre = (initialServiceIds ?? []).filter((id) => list.some((s) => s.id === id));
        const auto =
          pre.length > 0
            ? pre
            : list.length === 1 && !UNIT_PRICING.has(list[0].pricingType)
              ? [list[0].id]
              : [];
        if (auto.length) {
          setChosen(Object.fromEntries(auto.map((id) => [id, ""])));
          if (auto.every((id) => !UNIT_PRICING.has(list.find((s) => s.id === id)!.pricingType)))
            setStep(1);
        }
      })
      .catch(() => {})
      .finally(() => !cancelled && setServicesLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctor.id, needsAuth]);

  function items(): BookingItem[] {
    return chosenIds.map((id) => ({
      serviceId: id,
      quantity: chosen[id] ? Number(chosen[id]) : null,
      patientPackageId: packageFor[id] || null,
    }));
  }
  const [availableDays, setAvailableDays] = useState<AvailableDay[]>([]);
  const [daysLoading, setDaysLoading] = useState(true);
  const [daysError, setDaysError] = useState("");

  // One chosen day at a time; each day's data is fetched the first time it's picked.
  const [openDate, setOpenDate] = useState<string | null>(null);
  const [dayData, setDayData] = useState<Record<string, DayData>>({});
  const [dayLoading, setDayLoading] = useState<Record<string, boolean>>({});
  const [dayError, setDayError] = useState<Record<string, string>>({});

  const [selection, setSelection] = useState<Selection | null>(null);
  // Its own form: typing a note re-renders only the textarea, not this whole modal.
  const notesForm = useForm<{ notes: string }>({ defaultValues: { notes: "" } });
  const [isPending, startTransition] = useTransition();
  const [success, setSuccess] = useState(false);
  const [bookedOrder, setBookedOrder] = useState<number | null>(null);
  const [bookedArrival, setBookedArrival] = useState(false);
  const [bookedDay, setBookedDay] = useState(false);
  // Day-only, booked by staff: optional time already agreed with the patient.
  const [dayTime, setDayTime] = useState("");
  const [bookingError, setBookingError] = useState("");

  // First booking at this clinic: the patient answers the clinic's REQUIRED
  // health-profile questions on the confirm step (the booking actions refuse
  // without them). Not for staff booking on a patient's behalf (onBehalf).
  // Only questions missing when the modal opened are shown, plus any required
  // follow-up revealed as the patient answers its yes/no parent.
  const [healthQuestions, setHealthQuestions] = useState<HealthQuestionView[]>([]);
  const [healthAsk, setHealthAsk] = useState<Set<string>>(new Set());
  const [healthValues, setHealthValues] = useState<Record<string, string>>({});
  const healthRequired = healthAsk.size > 0;
  useEffect(() => {
    if (needsAuth || onBehalf) return;
    let cancelled = false;
    myHealthProfileStatusAction()
      .then((status) => {
        if (cancelled || !status.required) return;
        setHealthQuestions(status.questions);
        setHealthValues(toFormValues(status.answers));
        // Ask the missing ones + the required follow-ups of those (each shown
        // only once its parent's answer reveals it).
        const missing = new Set(status.missingIds);
        setHealthAsk(
          new Set([
            ...missing,
            ...status.questions
              .filter((q) => q.parentId && q.required && missing.has(q.parentId))
              .map((q) => q.id),
          ])
        );
      })
      .catch(() => {
        // Unknown → leave it to the booking action, which re-checks.
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsAuth, onBehalf]);

  // Load the doctor's available days once, up-front. Only dates + mode — each
  // day's slots/queue are loaded lazily on open so opening the list stays fast.
  const serviceKey = chosenIds.slice().sort().join(",");
  useEffect(() => {
    if (needsAuth || step !== 1) return;
    let cancelled = false;
    setDaysLoading(true);
    setDaysError("");
    // New services → new availability: drop what was loaded for the old ones.
    setDayData({});
    setDayError({});
    setOpenDate(null);
    setSelection(null);
    getAvailableDaysAction(doctor.id, chosenIds)
      .then((days) => {
        if (cancelled) return;
        setAvailableDays(days);
        if (days.length === 0)
          setDaysError(
            chosenIds.length
              ? "لا توجد أيام متاحة لهذه الخدمات مع هذا الطبيب حالياً"
              : "لا توجد أيام متاحة لهذا الطبيب حالياً"
          );
      })
      .catch(() => {
        if (!cancelled) setDaysError("تعذر تحميل الأيام المتاحة، يرجى المحاولة مجدداً");
      })
      .finally(() => {
        if (!cancelled) setDaysLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctor.id, needsAuth, step === 1, serviceKey]);

  // Confirm step: price the exact visit (branch, offer on that day, packages).
  const packageKey = JSON.stringify(packageFor);
  useEffect(() => {
    if (step !== 2 || !selection) return;
    let cancelled = false;
    setPreview(null);
    setPreviewError("");
    previewBookingAction({
      doctorId: doctor.id,
      slotId: selection.mode === "SLOT_BASED" ? selection.slot.id : null,
      date: selection.mode === "ORDER_BASED" ? selection.date : null,
      items: items(),
      patientId: patientId ?? null,
    }).then((res) => {
      if (cancelled) return;
      if (res.ok) setPreview(res);
      else setPreviewError(res.error);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, selection, packageKey]);

  async function toggleDay(date: string, mode: Mode) {
    // Collapse if already open.
    if (openDate === date) {
      setOpenDate(null);
      return;
    }
    setOpenDate(date);
    // Already loaded or in flight — nothing to fetch.
    if (dayData[date] || dayLoading[date]) return;

    setDayLoading((m) => ({ ...m, [date]: true }));
    setDayError((m) => ({ ...m, [date]: "" }));
    try {
      if (mode !== "SLOT_BASED") {
        const info = await getOrderBookingInfoAction(doctor.id, date, chosenIds);
        if (!info) {
          setDayError((m) => ({ ...m, [date]: "تعذّر تحميل حالة الطابور" }));
        } else {
          setDayData((m) => ({ ...m, [date]: { kind: "queue", info } }));
        }
      } else {
        const slots = await getAvailableSlotsAction(doctor.id, date, chosenIds);
        setDayData((m) => ({ ...m, [date]: { kind: "slots", slots } }));
        if (slots.length === 0)
          setDayError((m) => ({ ...m, [date]: "لا توجد مواعيد متاحة في هذا اليوم" }));
      }
    } catch {
      setDayError((m) => ({ ...m, [date]: "تعذّر التحميل، يرجى المحاولة مجدداً" }));
    } finally {
      setDayLoading((m) => ({ ...m, [date]: false }));
    }
  }

  function handleBook() {
    if (!selection) return;
    setBookingError("");
    startTransition(async () => {
      const notes = notesForm.getValues("notes").trim();
      // Save the health-profile answers first; the booking actions require them.
      if (!onBook && healthRequired) {
        const asked = healthQuestions.filter((q) => healthAsk.has(q.id));
        const missing = missingRequired(
          [{ id: "", title: "", description: null, archived: false, questions: healthQuestions }],
          formValuesToAnswers(healthQuestions, healthValues)
        ).filter((q) => healthAsk.has(q.id));
        if (missing.length > 0) {
          setBookingError("برجاء الإجابة على جميع الأسئلة المطلوبة في ملف المريض");
          return;
        }
        const saved = await saveMyHealthAnswersAction(
          Object.fromEntries(asked.map((q) => [q.id, healthValues[q.id] ?? null]))
        );
        if (!saved.ok) {
          setBookingError(saved.error ?? "تعذّر حفظ ملف المريض");
          return;
        }
        setHealthAsk(new Set());
      }
      if (onBook) {
        const res = await onBook(
          selection.mode === "ORDER_BASED" && selection.info.mode === "day" && dayTime
            ? { ...selection, scheduledTime: dayTime }
            : selection,
          notes,
          items()
        );
        if (res.ok) {
          setBookedArrival(res.mode === "arrival");
          setBookedDay(res.mode === "day");
          setBookedOrder(res.orderNumber ?? null);
          setSuccess(true);
        } else {
          setBookingError(res.error ?? "حدث خطأ غير متوقع");
        }
      } else if (selection.mode === "SLOT_BASED") {
        const res = await bookAppointmentAction(selection.slot.id, notes || undefined, items());
        if (res.ok) setSuccess(true);
        else setBookingError(res.error ?? "حدث خطأ غير متوقع");
      } else {
        const res = await bookOrderAppointmentAction(
          doctor.id,
          selection.date,
          notes || undefined,
          items()
        );
        if (res.ok) {
          setBookedArrival(res.mode === "arrival");
          setBookedDay(res.mode === "day");
          setBookedOrder(res.orderNumber ?? null);
          setSuccess(true);
        } else {
          setBookingError(res.error ?? "حدث خطأ غير متوقع");
        }
      }
    });
  }

  // Host-side summary (inline booking section).
  const progressServices = chosenIds
    .map((id) => services.find((s) => s.id === id)?.name)
    .filter((n): n is string => !!n);
  const progressDate = selection
    ? formatSlotDate(selection.date, { weekday: "long", day: "numeric", month: "long" })
    : null;
  const progressTime = !selection
    ? null
    : selection.mode === "SLOT_BASED"
      ? formatTime(selection.slot.startTime)
      : selection.info.mode === "arrival"
        ? "أسبقية الحضور"
        : selection.info.mode === "day"
          ? "حجز يوم"
          : `الدور ${selection.info.nextOrderNumber}`;
  const progressTotal = preview?.estimatedTotal ?? null;
  const progressKey = JSON.stringify([
    step,
    success,
    progressServices,
    progressDate,
    progressTime,
    progressTotal,
  ]);
  useEffect(() => {
    onProgress?.({
      step,
      success,
      services: progressServices,
      date: progressDate,
      time: progressTime,
      total: progressTotal,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- report on content change only
  }, [progressKey]);

  const initials = doctor.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

  const shell = (content: ReactNode) =>
    inline ? (
      <div className="flex flex-col overflow-hidden rounded-[18px] border border-border bg-surface shadow-[0_8px_24px_-18px_rgb(var(--brand-primary)/0.18)]">
        {content}
      </div>
    ) : (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent
          showCloseButton={false}
          className="flex max-h-[90vh] w-[calc(100%-2rem)] max-w-lg flex-col gap-0 overflow-hidden rounded-2xl border-0 bg-surface p-0 shadow-2xl"
        >
          {content}
        </DialogContent>
      </Dialog>
    );

  return shell(
    <>
      {/* Header (dialog only — the inline host shows the doctor itself) */}
      {!inline && (
        <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 rounded-xl">
              <AvatarFallback className="rounded-xl bg-primary font-heading text-sm font-bold text-white">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <DialogTitle className="font-sans text-sm font-semibold leading-normal tracking-normal text-text">
                {doctor.name}
              </DialogTitle>
              <DialogDescription className="font-sans text-xs text-text/50">
                {doctor.specialty}
              </DialogDescription>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="إغلاق"
            className="h-10 w-10 text-text/40 hover:text-text [&_svg]:size-5"
          >
            <X />
          </Button>
        </div>
      )}

      {/* Body */}
      <div className={inline ? "px-5 py-6 sm:px-7" : "min-h-0 flex-1 overflow-y-auto px-6 py-6"}>
        {/* Not logged in */}
        {needsAuth && (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/10">
              <LogIn className="h-7 w-7 text-accent" />
            </div>
            <div>
              <p className="font-heading text-lg font-bold text-text">سجّل دخولك للمتابعة</p>
              <p className="mt-1 font-sans text-sm text-text/50">تحتاج إلى حساب مريض لحجز موعد</p>
            </div>
            <div className="flex w-full flex-col gap-2">
              <Link
                href={loginHref}
                className="block w-full rounded-xl bg-primary py-3 text-center font-medium text-white transition-opacity hover:opacity-90"
              >
                تسجيل الدخول
              </Link>
              <Link
                href={registerHref}
                className="block w-full rounded-xl border border-border py-3 text-center font-medium text-text transition-colors hover:bg-muted"
              >
                إنشاء حساب جديد
              </Link>
            </div>
          </div>
        )}

        {/* Step 0 — Services */}
        {!needsAuth && step === 0 && !success && (
          <ServicesStep
            services={services}
            loading={servicesLoading}
            chosen={chosen}
            onChange={setChosen}
            onNext={() => setStep(1)}
            sticky={inline ? "top-28 -mx-5 px-5 sm:-mx-7 sm:px-7 xl:top-16" : "-top-6 -mx-6 px-6"}
          />
        )}

        {/* Step 1 — Day pills, then that day's times (or queue status) */}
        {!needsAuth && step === 1 && !success && (
          <div className="flex flex-col gap-4">
            {services.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="min-w-0 font-sans text-sm text-text/60">
                  <span className="font-semibold text-heading">الخدمات: </span>
                  {chosenIds.map((id) => services.find((s) => s.id === id)?.name).join("، ")}
                </p>
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1.5 font-sans text-xs font-semibold text-text/70 transition-colors hover:border-accent/50 hover:text-heading"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                  تعديل الخدمة
                </button>
              </div>
            )}

            {/* Date */}
            <div className="rounded-[20px] border border-border bg-background/60 p-4 sm:p-5">
              <p className="mb-3 flex items-center gap-2 font-heading text-[15px] font-semibold text-heading">
                <CalendarDays className="h-4 w-4 text-accent" />
                التاريخ المناسب
              </p>

              {daysLoading && (
                <div className="flex items-center justify-center py-6">
                  <Spinner className="size-6 text-accent" />
                </div>
              )}

              {daysError && !daysLoading && (
                <Alert
                  variant="destructive"
                  className="items-center border-transparent text-red-600"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {daysError}
                </Alert>
              )}

              {!daysLoading && availableDays.length > 0 && (
                <div
                  role="radiogroup"
                  aria-label="أيام العمل المتاحة"
                  className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]"
                >
                  {availableDays.map(({ date, mode }) => {
                    const on = openDate === date;
                    return (
                      <button
                        key={date}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => {
                          if (!on) toggleDay(date, mode);
                        }}
                        className={cn(
                          "flex w-[84px] shrink-0 snap-start flex-col items-center gap-0.5 rounded-2xl border px-2 py-2.5 text-center transition-[border-color,background-color,box-shadow]",
                          on
                            ? "border-primary bg-primary text-white shadow-[0_12px_24px_-12px_rgb(var(--brand-primary)/0.7)]"
                            : "border-border bg-surface text-text hover:border-accent/60"
                        )}
                      >
                        <span
                          className={cn(
                            "font-sans text-[11px]",
                            on ? "text-white/75" : "text-text/55"
                          )}
                        >
                          {formatSlotDate(date, { weekday: "long" })}
                        </span>
                        <span className="font-heading text-xl font-bold tabular-nums leading-none">
                          {formatSlotDate(date, { day: "numeric" })}
                        </span>
                        <span
                          className={cn(
                            "font-sans text-[11px]",
                            on ? "text-accent" : "text-text/55"
                          )}
                        >
                          {formatSlotDate(date, { month: "short" })}
                        </span>
                        {mode !== "SLOT_BASED" && (
                          <span
                            className={cn(
                              "mt-1 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-sans text-[10px] font-semibold",
                              on ? "bg-white/15 text-white" : "bg-accent/10 text-heading"
                            )}
                          >
                            <Users className="h-3 w-3" />
                            {mode === "ARRIVAL_BASED"
                              ? "أسبقية"
                              : mode === "DAY_ONLY"
                                ? "حجز يوم"
                                : "طابور"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Time (or queue) for the chosen day */}
            {openDate && (
              <div className="rounded-[20px] border border-border bg-background/60 p-4 sm:p-5">
                <p className="mb-3 flex items-center gap-2 font-heading text-[15px] font-semibold text-heading">
                  <Clock className="h-4 w-4 text-accent" />
                  {dayData[openDate]?.kind === "queue" ? "حالة اليوم" : "الوقت المتاح"}
                </p>

                {dayLoading[openDate] && (
                  <div className="flex items-center justify-center py-4">
                    <Spinner className="text-accent" />
                  </div>
                )}

                {dayError[openDate] && !dayLoading[openDate] && (
                  <Alert
                    variant="destructive"
                    className="items-center rounded-lg border-transparent px-3 py-2 text-red-600"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {dayError[openDate]}
                  </Alert>
                )}

                {(() => {
                  const date = openDate;
                  const data = dayData[date];
                  if (dayLoading[date] || !data) return null;
                  if (data.kind === "slots" && data.slots.length > 0)
                    return (
                      <ToggleGroup
                        type="single"
                        value={selection?.mode === "SLOT_BASED" ? selection.slot.id : ""}
                        onValueChange={(id) => {
                          const slot = data.slots.find((sl) => sl.id === id);
                          if (slot) setSelection({ mode: "SLOT_BASED", date, slot });
                        }}
                        className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6"
                      >
                        {data.slots.map((slot) => (
                          <ToggleGroupItem
                            key={slot.id}
                            value={slot.id}
                            className="h-auto rounded-xl border border-border bg-surface px-2 py-2.5 font-heading text-[13px] font-semibold tabular-nums text-text hover:border-accent/60 hover:bg-surface hover:text-text data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-white data-[state=on]:shadow-[0_10px_22px_-12px_rgb(var(--brand-primary)/0.7)]"
                          >
                            {formatTime(slot.startTime)}
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                    );
                  if (data.kind === "queue")
                    return (
                      <QueueBox
                        info={data.info}
                        selected={selection?.mode === "ORDER_BASED" && selection.date === date}
                        onSelect={() =>
                          setSelection({
                            mode: "ORDER_BASED",
                            date,
                            info: data.info,
                          })
                        }
                      />
                    );
                  return null;
                })()}
              </div>
            )}

            {selection && (
              <Button
                onClick={() => setStep(2)}
                className="mt-1 h-12 w-full rounded-2xl text-base font-semibold shadow-[0_14px_30px_-14px_rgb(var(--brand-primary)/0.7)] hover:bg-accent"
              >
                التالي — إضافة ملاحظات
              </Button>
            )}
          </div>
        )}

        {/* Step 2 — Notes + confirm */}
        {!needsAuth && step === 2 && !success && selection && (
          <div className="flex flex-col gap-5">
            {/* Summary */}
            <div className="rounded-xl bg-muted px-4 py-3">
              <p className="font-sans text-xs font-medium text-text/50">تفاصيل الموعد</p>
              <div className="mt-2 flex flex-col gap-1">
                {patientName && (
                  <div className="flex items-center justify-between">
                    <span className="font-sans text-sm text-text/70">المريض</span>
                    <span className="font-sans text-sm font-medium text-text">{patientName}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="font-sans text-sm text-text/70">التاريخ</span>
                  <span className="font-sans text-sm font-medium text-text">
                    {formatSlotDate(selection.date, {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>
                {selection.mode === "SLOT_BASED" ? (
                  <div className="flex items-center justify-between">
                    <span className="font-sans text-sm text-text/70">الوقت</span>
                    <span className="font-sans text-sm font-medium text-text">
                      {formatTime(selection.slot.startTime)} — {formatTime(selection.slot.endTime)}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="font-sans text-sm text-text/70">نظام الحجز</span>
                      <span className="font-sans text-sm font-medium text-text">
                        {selection.info.mode === "arrival"
                          ? "أسبقية الحضور — رقمك عند الوصول"
                          : selection.info.mode === "day"
                            ? "حجز يوم — الوقت يحدده فريق العيادة"
                            : `الدور — رقمك ${selection.info.nextOrderNumber}`}
                      </span>
                    </div>
                    {selection.info.mode === "day" && onBehalf && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-sans text-sm text-text/70">
                          الوقت المتفق عليه (اختياري)
                        </span>
                        <Input
                          type="time"
                          dir="ltr"
                          value={dayTime}
                          onChange={(e) => setDayTime(e.target.value)}
                          className="h-9 w-36"
                          aria-label="الوقت المتفق عليه"
                        />
                      </div>
                    )}
                    {selection.info.mode === "order" && selection.info.expectedTime && (
                      <div className="flex items-center justify-between">
                        <span className="font-sans text-sm text-text/70">الوقت المتوقع</span>
                        <span className="font-sans text-sm font-medium text-text">
                          ~{selection.info.expectedTime}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            <PreviewBox
              preview={preview}
              error={previewError}
              packageFor={packageFor}
              onPackage={(serviceId, ppId) => setPackageFor((m) => ({ ...m, [serviceId]: ppId }))}
            />

            {healthRequired && (
              <div className="flex flex-col gap-4 rounded-xl border border-accent/30 bg-accent/5 p-4">
                <div>
                  <p className="flex items-center gap-2 font-heading text-sm font-bold text-text">
                    <ClipboardList className="h-4 w-4 text-accent" />
                    ملف المريض
                  </p>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-text/60">
                    لأنه أول حجز لك لدينا، برجاء الإجابة على الأسئلة التالية ليطّلع عليها الطبيب.
                  </p>
                </div>
                <HealthQuestionsForm
                  tone="landing"
                  questions={healthQuestions}
                  values={healthValues}
                  onChange={(id, v) => setHealthValues((m) => ({ ...m, [id]: v }))}
                  include={(q) => healthAsk.has(q.id)}
                />
              </div>
            )}

            <FormField
              type="textarea"
              label={
                <>
                  ملاحظات للطبيب <span className="font-normal text-text/40">(اختياري)</span>
                </>
              }
              labelClassName="text-text"
              control={notesForm.control}
              name="notes"
              rows={3}
              placeholder="اكتب الأعراض أو أي معلومات تريد إبلاغ الطبيب بها..."
              controlClassName="px-4 py-3 text-text placeholder:text-text/30 focus-visible:border-accent focus-visible:ring-accent/20"
            />

            {bookingError && (
              <Alert variant="destructive" className="items-center border-transparent text-red-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {bookingError}
              </Alert>
            )}

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setStep(1);
                  setBookingError("");
                }}
                className="h-12 flex-1 text-base text-text"
              >
                رجوع
              </Button>
              <Button
                variant="accent"
                onClick={handleBook}
                loading={isPending}
                disabled={!preview}
                className="h-12 flex-1 text-base"
              >
                {isPending
                  ? "جارٍ الحجز..."
                  : selection.mode === "ORDER_BASED"
                    ? selection.info.mode !== "order"
                      ? "تأكيد الحجز"
                      : "تأكيد حجز الدور"
                    : "تأكيد الحجز"}
              </Button>
            </div>
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
              <CheckCircle className="h-8 w-8 text-emerald-600" />
            </div>
            <div>
              <p className="font-heading text-xl font-bold text-text">
                {bookedDay
                  ? "تم حجز اليوم!"
                  : bookedArrival
                    ? "تم حجز مكانك!"
                    : bookedOrder != null
                      ? "تم حجز دورك!"
                      : "تم الحجز بنجاح!"}
              </p>
              {onBehalf ? (
                <p className="mt-1 font-sans text-sm text-text/60">
                  تم تأكيد موعد {patientName} مع {doctor.name}
                  {bookedOrder != null && (
                    <span className="mt-0.5 block">
                      رقم الدور: <span className="font-bold text-accent">{bookedOrder}</span>
                    </span>
                  )}
                  {bookedArrival && (
                    <span className="mt-0.5 block text-text/50">
                      يُعطى رقم الدور عند الوصول حسب أسبقية الحضور
                    </span>
                  )}
                  {bookedDay && (
                    <span className="mt-0.5 block text-text/50">
                      {dayTime
                        ? `الوقت المسجّل: ${dayTime}`
                        : "لم يُحدَّد الوقت بعد — سجّله من صفحة الموعد بعد الاتفاق مع المريض"}
                    </span>
                  )}
                </p>
              ) : bookedDay ? (
                <p className="mt-1 font-sans text-sm text-text/60">{DAY_ONLY_PATIENT_NOTE_AR}</p>
              ) : bookedArrival ? (
                <p className="mt-1 font-sans text-sm text-text/60">
                  احضر إلى العيادة وسيتم إعطاؤك رقم دورك حسب أسبقية وصولك.
                  <span className="mt-0.5 block text-text/50">في انتظار التأكيد من العيادة</span>
                </p>
              ) : bookedOrder != null ? (
                <p className="mt-1 font-sans text-sm text-text/60">
                  رقمك في الطابور: <span className="font-bold text-accent">{bookedOrder}</span>
                  <span className="mt-0.5 block text-text/50">في انتظار التأكيد من العيادة</span>
                </p>
              ) : (
                <p className="mt-1 font-sans text-sm text-text/50">
                  موعدك مع {doctor.name} في انتظار التأكيد من العيادة
                </p>
              )}
            </div>
            <div className="flex w-full flex-col gap-2">
              {!onBehalf && (
                <Link
                  href={appointmentsHref}
                  className="block w-full rounded-xl bg-primary py-3 text-center font-medium text-white hover:opacity-90"
                >
                  عرض مواعيدي
                </Link>
              )}
              <Button
                variant="outline"
                onClick={onClose}
                className="h-12 w-full text-base text-text"
              >
                إغلاق
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/** Queue status + a single "join queue" action for an order-based day. */
function QueueBox({
  info,
  selected,
  onSelect,
}: {
  info: OrderInfo;
  selected: boolean;
  onSelect: () => void;
}) {
  if (!info.available) {
    return (
      <Alert variant="warning" className="items-center rounded-lg border-transparent px-3 py-2">
        <AlertCircle className="h-4 w-4 shrink-0" />
        اكتمل عدد الحجوزات المتاحة لهذا اليوم
      </Alert>
    );
  }
  // Day-only: the patient books the day; the clinic team calls to set the time.
  if (info.mode === "day") {
    return (
      <div className="flex flex-col gap-3">
        <div className="rounded-lg bg-accent/5 px-3 py-2.5">
          <p className="font-sans text-sm text-text">
            احجز هذا اليوم، و<span className="font-bold text-accent">سيتواصل معك فريق العيادة</span>{" "}
            لتحديد الوقت المناسب لك.
          </p>
          {info.remaining != null && (
            <p className="mt-1 font-sans text-xs text-text/60">
              المتبقّي اليوم: {info.remaining} حجز
            </p>
          )}
        </div>
        <Button
          variant="outline"
          onClick={onSelect}
          className={`h-auto w-full rounded-lg px-3 py-2.5 transition-all ${
            selected
              ? "border-accent bg-accent text-white shadow-md shadow-accent/20 hover:bg-accent hover:text-white"
              : "border-accent/40 bg-background text-accent hover:bg-accent/5 hover:text-accent"
          }`}
        >
          {selected ? "✓ تم اختيار اليوم" : "احجز هذا اليوم"}
        </Button>
      </div>
    );
  }

  // Arrival-priority: no fixed number at booking — reception assigns it on arrival.
  if (info.mode === "arrival") {
    return (
      <div className="flex flex-col gap-3">
        <div className="rounded-lg bg-accent/5 px-3 py-2.5">
          <p className="font-sans text-sm text-text">
            احجز مكانك الآن، ويُحدَّد رقم دورك{" "}
            <span className="font-bold text-accent">عند وصولك</span> إلى العيادة حسب أسبقية الحضور.
          </p>
          <div className="mt-1 flex flex-col gap-0.5 font-sans text-xs text-text/60">
            <span>من يصل أولاً يُخدَم أولاً — لا يوجد وقت أو رقم ثابت مسبقاً.</span>
            {info.remaining != null && <span>المتبقّي اليوم: {info.remaining} مكان</span>}
          </div>
        </div>
        <Button
          variant="outline"
          onClick={onSelect}
          className={`h-auto w-full rounded-lg px-3 py-2.5 transition-all ${
            selected
              ? "border-accent bg-accent text-white shadow-md shadow-accent/20 hover:bg-accent hover:text-white"
              : "border-accent/40 bg-background text-accent hover:bg-accent/5 hover:text-accent"
          }`}
        >
          {selected ? "✓ تم اختيار الحجز" : "احجز مكاني"}
        </Button>
      </div>
    );
  }

  const wait = queueWait(info);
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-lg bg-accent/5 px-3 py-2.5">
        <p className="font-sans text-sm text-text">
          سيكون دورك رقم <span className="font-bold text-accent">{info.nextOrderNumber}</span>
        </p>
        <p className="mt-1 font-sans text-xs leading-relaxed text-text/70">
          بمجرد الحجز تحصل على رقم دورك، ونُخبرك بالوقت المتوقع لكشفك تقريباً، ويمكنك متابعة كم
          تبقّى على دورك من خلالنا.
        </p>
        <div className="mt-1 flex flex-col gap-0.5 font-sans text-xs text-text/60">
          {info.expectedTime && (
            <span className="text-text/80">الوقت المتوقع للكشف: ~{info.expectedTime}</span>
          )}
          {info.currentOrder != null && (
            <span>
              {info.currentOrder > 0 ? `يُخدَم الآن رقم ${info.currentOrder}` : "لم يبدأ الكشف بعد"}
            </span>
          )}
          {wait != null && <span>الانتظار التقديري: ~{wait} دقيقة</span>}
          {info.remaining != null && <span>المتبقّي اليوم: {info.remaining} حجز</span>}
        </div>
      </div>
      <Button
        variant="outline"
        onClick={onSelect}
        className={`h-auto w-full rounded-lg px-3 py-2.5 transition-all ${
          selected
            ? "border-accent bg-accent text-white shadow-md shadow-accent/20 hover:bg-accent hover:text-white"
            : "border-accent/40 bg-background text-accent hover:bg-accent/5 hover:text-accent"
        }`}
      >
        {selected ? "✓ تم اختيار الدور" : "احجز دوري"}
      </Button>
    </div>
  );
}

/** Step 0: pick the services of the visit (estimated units for per-unit ones). */
function ServicesStep({
  services,
  loading,
  chosen,
  onChange,
  onNext,
  sticky,
}: {
  services: BookableService[];
  loading: boolean;
  chosen: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  onNext: () => void;
  /** Where the pinned bar sticks — the dialog's own scroll top, or below the
   *  landing page's fixed nav when inline — plus the negative margin / padding
   *  that make its band reach the container's edges. */
  sticky: string;
}) {
  const [category, setCategory] = useState<string>(ALL_CATEGORIES);
  if (loading)
    return (
      <div className="flex items-center justify-center py-6">
        <Spinner className="size-6 text-accent" />
      </div>
    );
  if (services.length === 0)
    return (
      <Alert variant="destructive" className="items-center border-transparent text-red-600">
        <AlertCircle className="h-4 w-4 shrink-0" />
        لا توجد خدمات متاحة للحجز مع هذا الطبيب حالياً
      </Alert>
    );
  const categories = [...new Set(services.map((s) => s.categoryName))];
  const shown =
    category === ALL_CATEGORIES ? services : services.filter((s) => s.categoryName === category);
  const count = Object.keys(chosen).length;

  const toggle = (id: string) => {
    const next = { ...chosen };
    if (id in next) delete next[id];
    else next[id] = "";
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="mb-1 font-heading text-base font-bold text-heading">اختر الخدمة</p>
          <p className="font-sans text-sm text-text/55">يمكنك اختيار أكثر من خدمة في نفس الزيارة</p>
        </div>
        {count > 0 && (
          <span className="rounded-full bg-accent/10 px-3 py-1 font-sans text-xs font-semibold text-heading">
            {count} {count === 1 ? "خدمة مختارة" : "خدمات مختارة"}
          </span>
        )}
      </div>

      {/* Pinned bar: the next button + the category chips, on a solid band
          that runs edge to edge, so the service cards scroll underneath and
          nothing is covered. On phones the chips are one swipeable row to keep
          the bar short; from sm up they wrap. */}
      <div
        className={cn(
          "sticky z-10 flex flex-col gap-3 border-b border-border/70 bg-surface pb-3 pt-2",
          sticky
        )}
      >
        <Button
          onClick={onNext}
          disabled={count === 0}
          className="h-12 w-full rounded-2xl text-base font-semibold shadow-[0_14px_30px_-14px_rgb(var(--brand-primary)/0.7)] hover:bg-accent disabled:bg-primary/45 disabled:opacity-100"
        >
          التالي — اختيار الموعد
        </Button>

        {categories.length > 1 && (
          <ToggleGroup
            type="single"
            value={category}
            onValueChange={(v) => v && setCategory(v)}
            className="-mx-1 flex flex-nowrap justify-start gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden"
          >
            {[ALL_CATEGORIES, ...categories].map((c) => (
              <ToggleGroupItem
                key={c}
                value={c}
                className="h-auto shrink-0 whitespace-nowrap rounded-xl border border-border bg-surface px-3.5 py-2 text-[13px] text-text/65 hover:bg-background hover:text-text data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:font-semibold data-[state=on]:text-white"
              >
                {c === ALL_CATEGORIES ? "الكل" : c}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
      </div>

      {/* Service cards — tap to add / remove */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((s) => {
          const on = s.id in chosen;
          const unit = UNIT_PRICING.has(s.pricingType);
          return (
            <div
              key={s.id}
              role="checkbox"
              aria-checked={on}
              tabIndex={0}
              onClick={() => toggle(s.id)}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  toggle(s.id);
                }
              }}
              className={cn(
                "relative flex cursor-pointer flex-col rounded-[18px] border bg-surface p-4 text-start outline-none transition-[border-color,box-shadow] focus-visible:ring-2 focus-visible:ring-accent/40",
                on
                  ? "border-accent shadow-[0_0_0_1px_rgb(var(--brand-accent)),0_16px_32px_-20px_rgb(var(--brand-primary)/0.45)]"
                  : "border-border hover:border-accent/50 hover:shadow-[0_16px_32px_-22px_rgb(var(--brand-primary)/0.3)]"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute end-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border transition-colors",
                  on ? "border-accent bg-accent text-white" : "border-border bg-surface"
                )}
              >
                {on && <Check className="h-3 w-3" />}
              </span>
              <span className="pe-7 font-sans text-[11px] font-semibold text-accent">
                {s.categoryName}
              </span>
              <span className="mt-1 pe-7 font-heading text-[15px] font-bold leading-snug text-heading">
                {s.name}
              </span>
              {s.description && (
                <span className="mt-1 line-clamp-2 font-sans text-xs leading-relaxed text-text/55">
                  {s.description}
                </span>
              )}
              <span aria-hidden="true" className="min-h-3 flex-1" />
              <span className="flex flex-wrap items-center gap-x-1.5 border-t border-border pt-3 font-sans text-[13px] font-semibold text-text">
                {servicePriceText({
                  pricingType: s.pricingType as PricingType,
                  price: s.price,
                  unitLabel: s.unitLabel,
                  priceMin: s.priceMin,
                  priceMax: s.priceMax,
                })}
                {s.durationMin ? (
                  <span className="text-text/55">· {durationText(s.durationMin)}</span>
                ) : null}
                {s.offerLabel && <span className="text-accent">· {s.offerLabel}</span>}
              </span>
              {on && unit && (
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={chosen[s.id]}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                  onChange={(e) => onChange({ ...chosen, [s.id]: e.target.value })}
                  placeholder={`الكمية التقديرية${s.unitLabel ? ` (${s.unitLabel})` : ""} — اختياري`}
                  className="mt-3 h-10 w-full rounded-xl border border-border bg-background px-3 font-sans text-sm text-text"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** "All" option of the service category chips. */
const ALL_CATEGORIES = "__all__";

/** Confirm step: the priced lines (branch price, offer, package) and the total. */
function PreviewBox({
  preview,
  error,
  packageFor,
  onPackage,
}: {
  preview: { lines: PreviewLine[]; estimatedTotal: number | null; totalDurationMin: number } | null;
  error: string;
  packageFor: Record<string, string>;
  onPackage: (serviceId: string, patientPackageId: string) => void;
}) {
  if (error)
    return (
      <Alert variant="destructive" className="items-center border-transparent text-red-600">
        <AlertCircle className="h-4 w-4 shrink-0" />
        {error}
      </Alert>
    );
  if (!preview)
    return (
      <div className="flex items-center justify-center py-3">
        <Spinner className="text-accent" />
      </div>
    );
  return (
    <div className="rounded-xl border border-border px-4 py-3">
      <p className="font-sans text-xs font-medium text-text/50">الخدمات</p>
      <div className="mt-2 flex flex-col gap-2">
        {preview.lines.map((l) => (
          <div key={l.serviceId} className="flex flex-col gap-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2">
              <span className="font-sans text-sm text-text">
                {l.serviceName}
                {l.unitLabel && l.quantity > 1 && (
                  <span className="text-text/50">
                    {" "}
                    · {l.quantity} {l.unitLabel}
                  </span>
                )}
              </span>
              <span className="font-sans text-sm font-medium text-text">
                {l.patientPackageId
                  ? "من الباقة"
                  : l.total != null
                    ? formatFee(l.total)
                    : decidedAtVisitText(l.priceMin, l.priceMax)}
                {!l.patientPackageId && !!l.discount && l.basePrice != null && (
                  <span className="ms-1 text-xs font-normal text-text/40 line-through">
                    {formatFee(l.unitLabel ? l.basePrice * l.quantity : l.basePrice)}
                  </span>
                )}
              </span>
            </div>
            {l.offerLabel && !l.patientPackageId && (
              <span className="font-sans text-xs text-accent">{l.offerLabel}</span>
            )}
            {l.packages.length > 0 && (
              <select
                value={packageFor[l.serviceId] ?? ""}
                onChange={(e) => onPackage(l.serviceId, e.target.value)}
                className="h-9 rounded-lg border border-border bg-surface px-2 font-sans text-xs text-text"
              >
                <option value="">ادفع الخدمة بشكل منفصل</option>
                {l.packages.map((p) => (
                  <option key={p.patientPackageId} value={p.patientPackageId}>
                    من باقة {p.name} — متبقٍ {p.available}{" "}
                    {p.creditType === "SESSIONS" ? "جلسة" : "وحدة"} (حتى {p.expiresOn})
                  </option>
                ))}
              </select>
            )}
          </div>
        ))}
        {(preview.lines.length > 1 || preview.totalDurationMin > 0) && (
          <div className="flex flex-wrap justify-between gap-x-2 border-t border-border pt-2 font-sans text-sm">
            <span className="text-text/70">
              {preview.lines.length > 1 ? "الإجمالي التقديري" : "المدة"}
              {preview.totalDurationMin ? ` · ${durationText(preview.totalDurationMin)}` : ""}
            </span>
            {preview.lines.length > 1 && preview.estimatedTotal != null && (
              <span className="font-semibold text-accent">{formatFee(preview.estimatedTotal)}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
