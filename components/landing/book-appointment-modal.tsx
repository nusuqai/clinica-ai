"use client";

import { useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { X, Clock, CheckCircle, AlertCircle, LogIn, Users, ClipboardList } from "lucide-react";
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
} from "@/lib/health-profile";
import HealthQuestionsForm from "@/components/health-profile/health-questions-form";
import { formatSlotDate, formatSlotTime } from "@/lib/slot-time";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatFee } from "@/lib/currency";
import { Input } from "@/components/ui/input";
import { DAY_ONLY_PATIENT_NOTE_AR } from "@/lib/availability/modes";
import {
  getBookableServicesAction,
  previewBookingAction,
  type BookableService,
  type PreviewLine,
} from "@/server/actions/booking";
import { decidedAtVisitText, durationText, servicePriceText } from "@/lib/catalog";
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

  // Accordion: at most one open day; each day's data is fetched on first open.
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

  const initials = doctor.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90vh] w-[calc(100%-2rem)] max-w-lg flex-col gap-0 overflow-hidden rounded-2xl border-0 bg-white p-0 shadow-2xl"
      >
        {/* Header */}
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

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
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
            />
          )}

          {/* Step 1 — Day accordion */}
          {!needsAuth && step === 1 && !success && (
            <div className="flex flex-col gap-5">
              {services.length > 0 && (
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="self-start font-sans text-xs text-accent hover:underline"
                >
                  الخدمات:{" "}
                  {chosenIds.map((id) => services.find((s) => s.id === id)?.name).join("، ")} —
                  تغيير
                </button>
              )}
              <div>
                <p className="mb-1 font-heading text-base font-bold text-text">اختر يوم الموعد</p>
                <p className="font-sans text-sm text-text/50">
                  اضغط على اليوم لعرض الأوقات المتاحة أو حالة الدور
                </p>
              </div>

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
                <Accordion
                  type="single"
                  collapsible
                  value={openDate ?? ""}
                  onValueChange={(value) => {
                    const day = availableDays.find((d) => d.date === value);
                    if (day) toggleDay(day.date, day.mode);
                    else setOpenDate(null);
                  }}
                  className="flex flex-col gap-2"
                >
                  {availableDays.map(({ date, mode }) => {
                    const data = dayData[date];
                    const loading = dayLoading[date];
                    const errorMsg = dayError[date];
                    return (
                      <AccordionItem
                        key={date}
                        value={date}
                        className="overflow-hidden rounded-xl border border-border"
                      >
                        {/* Day header */}
                        <AccordionTrigger className="gap-2 px-4 py-3 font-normal text-text hover:bg-muted/60 [&>svg]:text-text/40">
                          <span className="flex items-center gap-2">
                            <span className="font-sans text-sm font-medium text-text">
                              {formatSlotDate(date, {
                                weekday: "long",
                                day: "numeric",
                                month: "long",
                              })}
                            </span>
                            {mode !== "SLOT_BASED" && (
                              <Badge variant="accent" className="px-2 text-[11px]">
                                <Users className="h-3 w-3" />
                                {mode === "ARRIVAL_BASED"
                                  ? "أسبقية الحضور"
                                  : mode === "DAY_ONLY"
                                    ? "حجز يوم"
                                    : "طابور"}
                              </Badge>
                            )}
                          </span>
                        </AccordionTrigger>

                        {/* Day body — only mounted while open, so content stays lazy */}
                        <AccordionContent className="border-t border-border px-4 py-3">
                          {loading && (
                            <div className="flex items-center justify-center py-4">
                              <Spinner className="text-accent" />
                            </div>
                          )}

                          {errorMsg && !loading && (
                            <Alert
                              variant="destructive"
                              className="items-center rounded-lg border-transparent px-3 py-2 text-red-600"
                            >
                              <AlertCircle className="h-4 w-4 shrink-0" />
                              {errorMsg}
                            </Alert>
                          )}

                          {/* Slot-based day */}
                          {!loading && data?.kind === "slots" && data.slots.length > 0 && (
                            <>
                              <p className="mb-2 flex items-center gap-1.5 font-sans text-xs font-medium text-text/60">
                                <Clock className="h-3.5 w-3.5" />
                                اختر وقت الموعد
                              </p>
                              <ToggleGroup
                                type="single"
                                variant="accent"
                                value={selection?.mode === "SLOT_BASED" ? selection.slot.id : ""}
                                onValueChange={(id) => {
                                  const slot = data.slots.find((s) => s.id === id);
                                  if (slot) setSelection({ mode: "SLOT_BASED", date, slot });
                                }}
                                className="grid grid-cols-3 gap-2"
                              >
                                {data.slots.map((slot) => (
                                  <ToggleGroupItem
                                    key={slot.id}
                                    value={slot.id}
                                    className="h-auto rounded-lg bg-background px-3 py-2 text-text hover:border-accent/50 hover:bg-background hover:text-text"
                                  >
                                    {formatTime(slot.startTime)}
                                  </ToggleGroupItem>
                                ))}
                              </ToggleGroup>
                            </>
                          )}

                          {/* Order-based (queue) day */}
                          {!loading && data?.kind === "queue" && (
                            <QueueBox
                              info={data.info}
                              selected={
                                selection?.mode === "ORDER_BASED" && selection.date === date
                              }
                              onSelect={() =>
                                setSelection({
                                  mode: "ORDER_BASED",
                                  date,
                                  info: data.info,
                                })
                              }
                            />
                          )}
                        </AccordionContent>
                      </AccordionItem>
                    );
                  })}
                </Accordion>
              )}

              {selection && (
                <Button onClick={() => setStep(2)} className="mt-1 h-12 w-full text-base">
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
                        {formatTime(selection.slot.startTime)} —{" "}
                        {formatTime(selection.slot.endTime)}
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
                <Alert
                  variant="destructive"
                  className="items-center border-transparent text-red-600"
                >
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
      </DialogContent>
    </Dialog>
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
}: {
  services: BookableService[];
  loading: boolean;
  chosen: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  onNext: () => void;
}) {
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
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="mb-1 font-heading text-base font-bold text-text">اختر الخدمة</p>
        <p className="font-sans text-sm text-text/50">يمكنك اختيار أكثر من خدمة في نفس الزيارة</p>
      </div>
      {categories.map((cat) => (
        <div key={cat} className="flex flex-col gap-2">
          {categories.length > 1 && (
            <p className="font-sans text-xs font-semibold text-text/50">{cat}</p>
          )}
          {services
            .filter((s) => s.categoryName === cat)
            .map((s) => {
              const on = s.id in chosen;
              const unit = UNIT_PRICING.has(s.pricingType);
              return (
                <div
                  key={s.id}
                  className={`rounded-xl border px-4 py-3 transition-colors ${on ? "border-accent bg-accent/5" : "border-border"}`}
                >
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={(e) => {
                        const next = { ...chosen };
                        if (e.target.checked) next[s.id] = "";
                        else delete next[s.id];
                        onChange(next);
                      }}
                      className="mt-1 h-4 w-4 accent-[var(--color-accent,#0ea5e9)]"
                    />
                    <span className="flex-1">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                        <span className="font-sans text-sm font-medium text-text">{s.name}</span>
                        <span className="font-sans text-sm text-text/70">
                          {servicePriceText({
                            pricingType: s.pricingType as PricingType,
                            price: s.price,
                            unitLabel: s.unitLabel,
                            priceMin: s.priceMin,
                            priceMax: s.priceMax,
                          })}
                        </span>
                      </span>
                      <span className="mt-0.5 flex flex-wrap gap-x-3 font-sans text-xs text-text/50">
                        {s.durationMin ? <span>{durationText(s.durationMin)}</span> : null}
                        {s.offerLabel && <span className="text-accent">{s.offerLabel}</span>}
                      </span>
                      {s.description && (
                        <span className="mt-1 block font-sans text-xs text-text/50">
                          {s.description}
                        </span>
                      )}
                    </span>
                  </label>
                  {on && unit && (
                    <input
                      type="number"
                      min={1}
                      inputMode="numeric"
                      value={chosen[s.id]}
                      onChange={(e) => onChange({ ...chosen, [s.id]: e.target.value })}
                      placeholder={`الكمية التقديرية${s.unitLabel ? ` (${s.unitLabel})` : ""} — اختياري`}
                      className="mt-2 h-10 w-full rounded-lg border border-border px-3 font-sans text-sm text-text"
                    />
                  )}
                </div>
              );
            })}
        </div>
      ))}
      <Button
        onClick={onNext}
        disabled={Object.keys(chosen).length === 0}
        className="mt-1 h-12 w-full text-base"
      >
        التالي — اختيار الموعد
      </Button>
    </div>
  );
}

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
                className="h-9 rounded-lg border border-border bg-white px-2 font-sans text-xs text-text"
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
