"use client";

import { Check, CircleCheckBig } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { formatClock } from "@/lib/slot-time";
import { t, type L10n, type SiteDoctor, type SiteService } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import { useSite, A } from "../site-root";
import {
  DoctorPhoto,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  priceText,
  sectionFields,
  type SectionConfig,
} from "../sections/shared";
import { ConfirmBooking } from "./booking-confirm";
import {
  clinicCalendar,
  keepBooking,
  provides,
  sampleCalendar,
  takeKeptBooking,
  type Ask,
  type Free,
  type FreeDay,
  type KeptBooking,
} from "./booking-source";
import { Choice, ChoiceCard } from "./choice";
import { FormButton } from "./form";

interface Config extends SectionConfig {
  layout: "steps" | "side" | "single";
  first: "doctor" | "service";
  showPhotos: boolean;
  showPrices: boolean;
  showNotes: boolean;
  note: L10n;
  doneText: L10n;
}

type Step = "doctor" | "service" | "time" | "confirm";

const STEP_NAMES: Record<Step, L10n> = {
  doctor: { ar: "الطبيب", en: "Doctor" },
  service: { ar: "الخدمة", en: "Service" },
  time: { ar: "الموعد", en: "Time" },
  confirm: { ar: "التأكيد", en: "Confirm" },
};

const StartContext = createContext<string | null>(null);
/** What the pressed button already chose ("doctor=…"), for the booking window. */
export const BookingStartProvider = StartContext.Provider;

const DAYS_AT_ONCE = 7;

function BookingFlow(props: SectionProps<Config>) {
  const address = useSearchParams()?.toString() ?? "";
  const start = useContext(StartContext) ?? address;
  return <Booking key={start} start={new URLSearchParams(start)} {...props} />;
}

function Booking({ config: c, data, start }: SectionProps<Config> & { start: URLSearchParams }) {
  const { locale, live } = useSite();
  const ar = locale === "ar";
  const tag = ar ? "ar-EG" : "en-US";
  const calendar = live ? clinicCalendar : sampleCalendar;
  const radius = c.radius * 0.75;

  // Only what can really be booked: a service with a doctor, a doctor with a service.
  const allServices = data.services.filter(
    (s) => s.bookable !== false && data.doctors.some((d) => provides(d, s))
  );
  const able = data.doctors.filter((d) => allServices.some((s) => provides(d, s)));
  const inBranch = able.filter((d) => d.branchIds.includes(start.get("branch") ?? ""));
  const allDoctors = inBranch.length ? inBranch : able;

  const askedDoctor = allDoctors.find((d) => d.id === start.get("doctor"));
  const askedService = allServices.find((s) => s.id === start.get("service"));
  const steps: Step[] =
    (askedService ? "service" : askedDoctor ? "doctor" : c.first) === "doctor"
      ? ["doctor", "service", "time", "confirm"]
      : ["service", "doctor", "time", "confirm"];

  const [specialty, setSpecialty] = useState<string | null>(
    allDoctors.find((d) => d.specialtyId === start.get("specialty"))?.specialtyId ?? null
  );
  const [doctorId, setDoctorId] = useState<string | null>(askedDoctor?.id ?? null);
  const [serviceIds, setServiceIds] = useState<string[]>(askedService ? [askedService.id] : []);
  const [branchId, setBranchId] = useState<string | null>(start.get("branch"));
  const [at, setAt] = useState(askedDoctor || askedService ? 1 : 0);
  const [days, setDays] = useState<FreeDay[] | null>(null);
  const [shownDays, setShownDays] = useState(DAYS_AT_ONCE);
  const [day, setDay] = useState<FreeDay | null>(null);
  const [times, setTimes] = useState<Free[] | null>(null);
  const [free, setFree] = useState<Free | null>(null);
  const [lost, setLost] = useState(false);
  const [gone, setGone] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [notes, setNotes] = useState("");
  const [done, setDone] = useState<{ order: number | null } | null>(null);
  /** A choice made before signing in, until its day and time are found again. */
  const kept = useRef<KeptBooking | null>(null);

  const doctor = allDoctors.find((d) => d.id === doctorId) ?? null;
  const services = allServices.filter((s) => serviceIds.includes(s.id));
  const branches = data.branches.filter((b) => !doctor || doctor.branchIds.includes(b.id));
  const branch = branches.find((b) => b.id === branchId) ?? branches[0] ?? null;
  const single = c.layout === "single";

  useEffect(() => {
    const before = live?.user ? takeKeptBooking() : null;
    if (!before) return;
    kept.current = before;
    setDoctorId(before.doctorId);
    setServiceIds(before.serviceIds);
    setBranchId(before.branchId);
    setNotes(before.notes);
    setAt(3);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  // ── Free days, then the free times of the chosen day ──
  const ask: Ask | null =
    doctor && services.length
      ? { doctorId: doctor.id, serviceIds: services.map((s) => s.id), branchId: branch?.id ?? null }
      : null;
  const askKey = ask && JSON.stringify(ask);
  useEffect(() => {
    setDays(null);
    setDay(null);
    setFree(null);
    setLost(false);
    if (!ask) return;
    let stale = false;
    calendar
      .days(ask)
      .then((found) => {
        if (stale) return;
        const before = found.findIndex((d) => d.date === kept.current?.date);
        if (kept.current && before < 0) giveUpKept();
        setDays(found);
        setShownDays(Math.max(DAYS_AT_ONCE, before + 1));
        setDay(found[Math.max(before, 0)] ?? null);
      })
      .catch(() => !stale && setLost(true));
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `askKey` is the whole question
  }, [askKey, attempt]);

  useEffect(() => {
    setTimes(null);
    setFree(null);
    if (!ask || !day) return;
    let stale = false;
    calendar
      .free(ask, day)
      .then((found) => {
        if (stale) return;
        setTimes(found);
        const before = found.find((f) => f.id === kept.current?.freeId);
        if (kept.current && !before) giveUpKept();
        kept.current = null;
        // A day without exact times has one thing to choose: the day.
        setFree(before ?? (day.timed ? null : (found[0] ?? null)));
      })
      .catch(() => !stale && setLost(true));
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `day` follows the question
  }, [day]);

  /** Someone else took the time while the patient was signing in. */
  const giveUpKept = () => {
    kept.current = null;
    setGone(true);
    setAt(2);
  };

  // ── Wording ──
  const dayText = (date: string) =>
    new Intl.DateTimeFormat(tag, {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(new Date(date));
  const timeText = (iso: string) =>
    new Intl.DateTimeFormat(tag, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(
      new Date(iso)
    );
  const turnText = ({ at, turn }: Free) => {
    if (at) return timeText(at);
    if (turn?.kind === "order")
      return ar
        ? `دورك رقم ${turn.number.toLocaleString(tag)}${turn.expected ? `، قرابة ${formatClock(turn.expected)}` : ""}`
        : `Number ${turn.number}${turn.expected ? `, around ${turn.expected}` : ""}`;
    if (turn?.kind === "arrival") return ar ? "بأسبقية الحضور" : "First come, first served";
    return ar ? "تتصل بك العيادة لتحديد الساعة" : "The clinic calls you to set the time";
  };

  const answered: Record<Step, string | null> = {
    doctor: doctor && t(doctor.name, locale),
    service: services.length ? services.map((s) => t(s.name, locale)).join(ar ? "، " : ", ") : null,
    time: day && free && `${dayText(day.date)}${ar ? "، " : ", "}${turnText(free)}`,
    confirm: null,
  };
  const ready = steps.slice(0, 3).every((s) => answered[s]);

  // ── Choosing ──
  const pickDoctor = (d: SiteDoctor) => {
    setDoctorId(d.id);
    setServiceIds(services.filter((s) => provides(d, s)).map((s) => s.id));
  };
  const pickService = (s: SiteService) => {
    if (serviceIds.includes(s.id)) return setServiceIds(serviceIds.filter((id) => id !== s.id));
    const all = [...services, s];
    const canDoAll = (d: SiteDoctor) => all.every((x) => provides(d, x));
    // One visit is with one doctor. With nobody for all of them, start again from this one.
    setServiceIds(allDoctors.some(canDoAll) ? all.map((x) => x.id) : [s.id]);
    if (doctor && !canDoAll(doctor)) setDoctorId(null);
  };
  const inReach = (step: Step, specialtyId: string | null, fits: boolean) =>
    step === steps[0] ? !specialty || specialtyId === specialty : fits;

  // A filter that would leave nothing to choose is not offered.
  const first: { specialtyId: string | null }[] = steps[0] === "doctor" ? allDoctors : allServices;
  const specialties = data.specialties.filter((s) => first.some((x) => x.specialtyId === s.id));
  const chips = specialties.length > 1 && (
    <div
      role="group"
      aria-label={ar ? "التخصص" : "Specialty"}
      className="mb-5 flex flex-wrap gap-2"
    >
      {[null, ...specialties.map((s) => s.id)].map((id) => (
        <Choice key={id ?? "all"} on={specialty === id} radius={99} onPick={() => setSpecialty(id)}>
          {id
            ? t(specialties.find((s) => s.id === id)!.name, locale)
            : ar
              ? "كل التخصصات"
              : "All specialties"}
        </Choice>
      ))}
    </div>
  );
  const quiet = (text: string) => (
    <p role="status" className="py-6 text-muted-foreground">
      {text}
    </p>
  );

  const body: Record<Step, ReactNode> = {
    doctor: (
      <>
        {steps[0] === "doctor" && chips}
        <ul className="grid gap-3 sm:grid-cols-2">
          {allDoctors
            .filter((d) =>
              inReach(
                "doctor",
                d.specialtyId,
                services.every((s) => provides(d, s))
              )
            )
            .map((d) => (
              <li key={d.id}>
                <ChoiceCard on={d.id === doctorId} radius={c.radius} onPick={() => pickDoctor(d)}>
                  {c.showPhotos && (
                    <DoctorPhoto doctor={d} className="size-16 shrink-0 rounded-full" />
                  )}
                  <span className="min-w-0">
                    <span className="site-heading block text-[length:var(--step-1)] text-heading">
                      {t(d.name, locale)}
                    </span>
                    <span className="block">{t(d.title, locale)}</span>
                  </span>
                </ChoiceCard>
              </li>
            ))}
        </ul>
      </>
    ),
    service: (
      <>
        {steps[0] === "service" && chips}
        <ul className="grid gap-3 sm:grid-cols-2">
          {allServices
            .filter((s) => inReach("service", s.specialtyId, !doctor || provides(doctor, s)))
            .map((s) => (
              <li key={s.id}>
                <ChoiceCard
                  on={serviceIds.includes(s.id)}
                  radius={c.radius}
                  onPick={() => pickService(s)}
                >
                  <span className="min-w-0">
                    <span className="block font-bold text-heading">
                      <bdi>{t(s.name, locale)}</bdi>
                    </span>
                    {c.showPrices && <span className="block">{priceText(s.price, locale)}</span>}
                  </span>
                </ChoiceCard>
              </li>
            ))}
        </ul>
      </>
    ),
    time: (
      <div className="space-y-6">
        {gone && (
          <p role="alert" className="font-bold text-heading">
            {ar
              ? "حُجز الموعد الذي اخترته قبل أن تكمل. اختر موعدًا آخر."
              : "The time you chose was taken meanwhile. Choose another."}
          </p>
        )}
        {branches.length > 1 && (
          <div role="group" aria-label={ar ? "الفرع" : "Branch"} className="flex flex-wrap gap-2">
            {branches.map((b) => (
              <Choice
                key={b.id}
                on={b.id === branch?.id}
                radius={radius}
                onPick={() => setBranchId(b.id)}
              >
                {t(b.name, locale)}
              </Choice>
            ))}
          </div>
        )}
        {!ask ? (
          quiet(ar ? "اختر الطبيب والخدمة أولًا." : "Choose the doctor and service first.")
        ) : lost ? (
          <div role="alert" className="space-y-4">
            <p>{ar ? "تعذر تحميل المواعيد." : "The free times did not load."}</p>
            <FormButton look="outline" radius={radius} onClick={() => setAttempt(attempt + 1)}>
              {ar ? "حاول مرة أخرى" : "Try again"}
            </FormButton>
          </div>
        ) : !days ? (
          quiet(ar ? "نبحث عن أقرب المواعيد…" : "Looking for the nearest times…")
        ) : !days.length ? (
          quiet(
            ar
              ? "لا توجد مواعيد متاحة الآن. اختر طبيبًا أو فرعًا آخر، أو اتصل بنا."
              : "Nothing is free right now. Try another doctor or branch, or call us."
          )
        ) : (
          <>
            <div
              role="group"
              aria-label={ar ? "اليوم" : "Day"}
              className="grid grid-cols-4 gap-2 sm:grid-cols-7"
            >
              {days.slice(0, shownDays).map((d) => (
                <Choice
                  key={d.date}
                  on={d === day}
                  radius={radius}
                  className="flex-col px-1 py-2.5"
                  onPick={() => setDay(d)}
                >
                  <span className="sr-only">{dayText(d.date)}</span>
                  <span aria-hidden className="text-[length:var(--step-sm)]">
                    {new Intl.DateTimeFormat(tag, { weekday: "short", timeZone: "UTC" }).format(
                      new Date(d.date)
                    )}
                  </span>
                  <span
                    aria-hidden
                    className="site-heading text-[length:var(--step-2)] leading-none"
                  >
                    {new Intl.DateTimeFormat(tag, { day: "numeric", timeZone: "UTC" }).format(
                      new Date(d.date)
                    )}
                  </span>
                  <span aria-hidden className="text-[length:var(--step-sm)]">
                    {new Intl.DateTimeFormat(tag, { month: "short", timeZone: "UTC" }).format(
                      new Date(d.date)
                    )}
                  </span>
                </Choice>
              ))}
            </div>
            {shownDays < days.length && (
              <button
                type="button"
                onClick={() => setShownDays(shownDays + DAYS_AT_ONCE)}
                className="inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-4"
              >
                {ar ? "أيام أخرى" : "More days"}
              </button>
            )}
            {!times ? (
              quiet(ar ? "لحظة…" : "One moment…")
            ) : !times.length ? (
              quiet(ar ? "اكتمل الحجز في هذا اليوم. اختر يومًا آخر." : "This day is full.")
            ) : (
              <div
                role="group"
                aria-label={ar ? "الساعة" : "Time"}
                className={cn("grid gap-2", day?.timed && "grid-cols-3 sm:grid-cols-4")}
              >
                {times.map((f) => (
                  <Choice
                    key={f.id}
                    on={f.id === free?.id}
                    radius={radius}
                    onPick={() => {
                      setFree(f);
                      setGone(false);
                    }}
                  >
                    {turnText(f)}
                  </Choice>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    ),
    confirm: null,
  };

  const notesField = c.showNotes && (
    <label className="block">
      <span className="mb-1.5 block font-bold text-heading">
        {ar
          ? "شيء يعرفه الطبيب قبل الزيارة؟ (اختياري)"
          : "Anything the doctor should know? (optional)"}
      </span>
      <textarea
        rows={3}
        maxLength={1000}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        className="w-full border border-border bg-surface p-4 text-text outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ borderRadius: radius }}
      />
    </label>
  );
  const link = "font-bold text-brand-ink underline underline-offset-4";
  const keep = () =>
    live && ask && day && free && keepBooking({ ...ask, date: day.date, freeId: free.id, notes });

  body.confirm = (
    <div className="space-y-6">
      {c.layout === "steps" && <Summary steps={steps} answered={answered} branch={branch?.name} />}
      {live?.user ? (
        !live.user.patient ? (
          <p>الحجز من الموقع لحسابات المرضى. احجز للمريض من لوحة العيادة.</p>
        ) : (
          ask &&
          day &&
          free && (
            <ConfirmBooking
              key={free.id}
              ask={ask}
              day={day}
              free={free}
              radius={radius}
              notes={notes}
              notesField={notesField}
              onBooked={(order) => setDone({ order })}
            />
          )
        )
      ) : (
        <>
          {notesField}
          <p>
            {ar
              ? "تحتاج حسابًا لتأكيد الحجز، ويبقى ما اخترته كما هو. "
              : "You need an account to confirm. Your choices are kept. "}
            <A href="/login" onClick={keep} className={link}>
              {ar ? "سجل دخولك" : "Sign in"}
            </A>{" "}
            {ar ? "أو" : "or"}{" "}
            <A href="/register" onClick={keep} className={link}>
              {ar ? "أنشئ حسابًا" : "create one"}
            </A>
            .
          </p>
        </>
      )}
    </div>
  );

  /** In the studio only: a real booking is confirmed by the last step itself. */
  const finish = !live && (
    <FormButton radius={radius} disabled={!ready} onClick={() => setDone({ order: null })}>
      {ar ? "تأكيد الحجز" : "Confirm booking"}
    </FormButton>
  );
  const note = t(c.note, locale);

  if (done)
    return (
      <Section id="book" config={c}>
        <div role="status" className="mx-auto max-w-xl text-center">
          <CircleCheckBig aria-hidden className="mx-auto size-14 text-brand-ink" />
          <h2 className="site-heading mt-5 text-[length:var(--step-4)] text-heading">
            {ar ? "تم الحجز" : "You are booked"}
          </h2>
          {done.order !== null && (
            <p className="mt-2 text-[length:var(--step-2)] font-bold text-heading">
              {ar ? `دورك رقم ${done.order.toLocaleString(tag)}` : `Number ${done.order}`}
            </p>
          )}
          <p className="mb-8 mt-2 text-[length:var(--step-1)]">{t(c.doneText, locale)}</p>
          <Summary steps={steps} answered={answered} branch={branch?.name} />
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            <FormButton
              look="outline"
              radius={radius}
              onClick={() => {
                setDone(null);
                setAt(0);
                setAttempt(attempt + 1);
              }}
            >
              {ar ? "حجز موعد آخر" : "Book another visit"}
            </FormButton>
            <A href="/account" className={cn(link, "inline-flex min-h-11 items-center")}>
              {ar ? "مواعيدي" : "My visits"}
            </A>
          </div>
        </div>
      </Section>
    );

  if (single)
    return (
      <Section id="book" config={c}>
        <SectionHead config={c} />
        <ol className="mx-auto max-w-3xl space-y-12">
          {steps.map((step, i) => (
            <li key={step}>
              <h3 className="site-heading mb-5 flex items-center gap-3 text-[length:var(--step-2)] text-heading">
                <StepMark n={i + 1} done={!!answered[step]} on />
                {t(STEP_NAMES[step], locale)}
              </h3>
              {step !== "confirm" || ready || !live
                ? body[step]
                : quiet(ar ? "أكمل الخطوات السابقة أولًا." : "Finish the steps above first.")}
            </li>
          ))}
        </ol>
        {(finish || note) && (
          <div className="mx-auto mt-10 max-w-3xl border-t border-border pt-8">
            {finish}
            {note && <p className="mt-4 text-muted-foreground">{note}</p>}
          </div>
        )}
      </Section>
    );

  const step = steps[at];
  return (
    <Section id="book" config={c}>
      <SectionHead config={c} />
      <div
        className={cn(
          c.layout === "side"
            ? "grid items-start gap-10 lg:grid-cols-[1.7fr_1fr] lg:gap-14"
            : "mx-auto max-w-3xl"
        )}
      >
        <div>
          <ol className="mb-8 flex items-center">
            {steps.map((s, i) => (
              <li key={s} className={cn("flex items-center", i > 0 && "flex-1")}>
                {i > 0 && (
                  <span
                    aria-hidden
                    className={cn("mx-2 h-0.5 flex-1", i <= at ? "bg-primary" : "bg-border")}
                  />
                )}
                <button
                  type="button"
                  aria-current={i === at ? "step" : undefined}
                  disabled={i > at && !steps.slice(0, i).every((x) => answered[x])}
                  onClick={() => setAt(i)}
                  className={cn(
                    "flex min-h-11 items-center gap-2 disabled:cursor-default",
                    i === at ? "font-bold text-heading" : "text-muted-foreground"
                  )}
                >
                  <StepMark n={i + 1} done={i < at && !!answered[s]} on={i <= at} />
                  <span className={cn(i !== at && "max-sm:sr-only")}>
                    {t(STEP_NAMES[s], locale)}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div key={step} className="site-fade min-h-[320px]">
            {step === "confirm" && !ready ? quiet(ar ? "لحظة…" : "One moment…") : body[step]}
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
            {at > 0 ? (
              <FormButton look="outline" radius={radius} onClick={() => setAt(at - 1)}>
                {ar ? "رجوع" : "Back"}
              </FormButton>
            ) : (
              <span />
            )}
            {step === "confirm" ? (
              finish
            ) : (
              <FormButton radius={radius} disabled={!answered[step]} onClick={() => setAt(at + 1)}>
                {ar ? "التالي" : "Next"}
              </FormButton>
            )}
          </div>
          {note && <p className="mt-4 text-muted-foreground">{note}</p>}
        </div>
        {c.layout === "side" && (
          <aside
            aria-label={ar ? "ملخص الحجز" : "Your booking"}
            className="border border-border bg-surface p-6 lg:sticky lg:top-28"
            style={{ borderRadius: c.radius }}
          >
            <h3 className="site-heading mb-4 text-[length:var(--step-2)] text-heading">
              {ar ? "حجزك" : "Your booking"}
            </h3>
            <Summary steps={steps} answered={answered} branch={branch?.name} />
          </aside>
        )}
      </div>
    </Section>
  );
}

function StepMark({ n, done, on }: { n: number; done: boolean; on: boolean }) {
  const { locale } = useSite();
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full text-[length:var(--step-sm)] font-bold",
        on ? "bg-primary text-primary-foreground" : "bg-secondary text-heading"
      )}
    >
      {done ? <Check className="size-4" /> : n.toLocaleString(locale === "ar" ? "ar-EG" : "en-US")}
    </span>
  );
}

function Summary({
  steps,
  answered,
  branch,
}: {
  steps: Step[];
  answered: Record<Step, string | null>;
  branch?: L10n;
}) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const rows = [
    ...steps
      .filter((s) => s !== "confirm")
      .map((s) => ({ name: t(STEP_NAMES[s], locale), value: answered[s] })),
    { name: ar ? "الفرع" : "Branch", value: branch ? t(branch, locale) : null },
  ];
  return (
    <dl className="border-t border-border text-start">
      {rows.map((r) => (
        <div key={r.name} className="flex justify-between gap-6 border-b border-border py-3">
          <dt>{r.name}</dt>
          <dd
            className={cn("text-end", r.value ? "font-bold text-heading" : "text-muted-foreground")}
          >
            {r.value ?? (ar ? "لم تختره بعد" : "Not chosen yet")}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export const bookingFlow = defineDesign<Config>({
  id: "booking-flow",
  name: "حجز موعد",
  description:
    "الطبيب ثم الخدمة ثم الموعد ثم التأكيد، أو الخدمة أولًا. البيانات من العيادة دائمًا حتى لا يحجز مريض شيئًا غير موجود.",
  needs: "doctors",
  Component: BookingFlow,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "احجز موعدك", en: "Book a visit" },
    intro: { ar: "", en: "" },
    layout: "steps",
    first: "doctor",
    showPhotos: true,
    showPrices: true,
    showNotes: true,
    note: {
      ar: "الدفع في العيادة. يمكنك الإلغاء من حسابك.",
      en: "Pay at the clinic. You can cancel from your account.",
    },
    doneText: {
      ar: "تجد الموعد في حسابك في أي وقت. احضر قبله بعشر دقائق.",
      en: "Find the visit in your account at any time. Please come ten minutes early.",
    },
    paddingY: 72,
  },
  variants: [
    { id: "steps", name: "خطوة خطوة", config: { align: "center" } },
    { id: "side", name: "خطوات وبجوارها ملخص", config: { layout: "side" } },
    {
      id: "single",
      name: "كل الخطوات في صفحة واحدة",
      config: { layout: "single", first: "service", align: "center" },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "select",
      key: "first",
      label: "يبدأ باختيار",
      group: "content",
      options: [
        { value: "doctor", label: "الطبيب" },
        { value: "service", label: "الخدمة" },
      ],
    },
    { type: "boolean", key: "showPhotos", label: "صور الأطباء", group: "content" },
    { type: "boolean", key: "showPrices", label: "أسعار الخدمات", group: "content" },
    { type: "boolean", key: "showNotes", label: "خانة ملاحظات للطبيب", group: "content" },
    { type: "text", key: "note", label: "سطر تحت الأزرار", group: "content", multiline: true },
    {
      type: "text",
      key: "doneText",
      label: "رسالة بعد الحجز",
      group: "content",
      multiline: true,
    },
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "الشكل",
      group: "layout",
      options: [
        { value: "steps", label: "خطوة خطوة" },
        { value: "side", label: "بجوارها ملخص" },
        { value: "single", label: "صفحة واحدة" },
      ],
    },
  ]),
});
