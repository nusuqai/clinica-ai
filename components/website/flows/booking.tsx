"use client";

import { Check, CircleCheckBig } from "lucide-react";
import { useState, type ReactNode } from "react";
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

// Stand-ins until the real free times are connected.
const SAMPLE_TIMES = ["10:00", "10:30", "12:00", "13:30", "17:00", "18:30", "19:00", "20:30"];
const nextDays = () =>
  Array.from({ length: 7 }, (_, i) => {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() + i);
    return day;
  });

function BookingFlow({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const tag = ar ? "ar-EG" : "en-US";
  const [days] = useState(nextDays);
  const [specialty, setSpecialty] = useState<string | null>(null);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [branchId, setBranchId] = useState<string | null>(null);
  const [day, setDay] = useState(0);
  const [time, setTime] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const [done, setDone] = useState(false);

  const steps: Step[] =
    c.first === "doctor"
      ? ["doctor", "service", "time", "confirm"]
      : ["service", "doctor", "time", "confirm"];
  const doctor = data.doctors.find((d) => d.id === doctorId) ?? null;
  const services = data.services.filter((s) => serviceIds.includes(s.id));
  // Whatever was chosen first narrows what comes after it.
  const bound = c.first === "doctor" ? doctor?.specialtyId : services[0]?.specialtyId;
  const branches = data.branches.filter((b) => !doctor || doctor.branchIds.includes(b.id));
  const branch = branches.find((b) => b.id === branchId) ?? branches[0] ?? null;
  const single = c.layout === "single";

  const dayText = (date: Date) =>
    new Intl.DateTimeFormat(tag, { weekday: "long", day: "numeric", month: "long" }).format(date);
  const timeText = (value: string) =>
    new Intl.DateTimeFormat(tag, { hour: "numeric", minute: "2-digit" }).format(
      new Date(`2000-01-01T${value}`)
    );

  const answered: Record<Step, string | null> = {
    doctor: doctor && t(doctor.name, locale),
    service: services.length ? services.map((s) => t(s.name, locale)).join(ar ? "، " : ", ") : null,
    time: time && `${dayText(days[day])}، ${timeText(time)}`,
    confirm: null,
  };
  const ready = steps.slice(0, 3).every((s) => answered[s]);

  const chips = (
    <div
      role="group"
      aria-label={ar ? "التخصص" : "Specialty"}
      className="mb-5 flex flex-wrap gap-2"
    >
      {[null, ...data.specialties.map((s) => s.id)].map((id) => (
        <Choice key={id ?? "all"} on={specialty === id} radius={99} onPick={() => setSpecialty(id)}>
          {id
            ? t(data.specialties.find((s) => s.id === id)!.name, locale)
            : ar
              ? "كل التخصصات"
              : "All specialties"}
        </Choice>
      ))}
    </div>
  );
  /** The first step is open to all; the second follows what the first allows. */
  const inReach = (step: Step, id: string | null) =>
    step === steps[0] ? !specialty || id === specialty : !bound || id === bound;

  const pickDoctor = (d: SiteDoctor) => {
    setDoctorId(d.id);
    setTime(null);
    if (c.first === "doctor" && d.specialtyId !== doctor?.specialtyId) setServiceIds([]);
  };
  const pickService = (s: SiteService) => {
    const on = serviceIds.includes(s.id);
    // One visit is one specialty, as in the clinic's own calendar.
    const kept = serviceIds.filter(
      (id) => data.services.find((x) => x.id === id)?.specialtyId === s.specialtyId
    );
    setServiceIds(on ? serviceIds.filter((id) => id !== s.id) : [...kept, s.id]);
    if (c.first === "service" && doctor && doctor.specialtyId !== s.specialtyId) setDoctorId(null);
  };

  const body: Record<Step, ReactNode> = {
    doctor: (
      <>
        {steps[0] === "doctor" && data.specialties.length > 1 && chips}
        <ul className="grid gap-3 sm:grid-cols-2">
          {data.doctors
            .filter((d) => inReach("doctor", d.specialtyId))
            .map((d) => (
              <li key={d.id}>
                <Card on={d.id === doctorId} radius={c.radius} onPick={() => pickDoctor(d)}>
                  {c.showPhotos && (
                    <DoctorPhoto doctor={d} className="size-16 shrink-0 rounded-full" />
                  )}
                  <span className="min-w-0">
                    <span className="site-heading block text-[length:var(--step-1)] text-heading">
                      {t(d.name, locale)}
                    </span>
                    <span className="block">{t(d.title, locale)}</span>
                  </span>
                </Card>
              </li>
            ))}
        </ul>
      </>
    ),
    service: (
      <>
        {steps[0] === "service" && data.specialties.length > 1 && chips}
        <ul className="grid gap-3 sm:grid-cols-2">
          {data.services
            .filter((s) => inReach("service", s.specialtyId))
            .map((s) => (
              <li key={s.id}>
                <Card
                  on={serviceIds.includes(s.id)}
                  radius={c.radius}
                  onPick={() => pickService(s)}
                >
                  <span className="min-w-0">
                    <span className="block font-bold text-heading">{t(s.name, locale)}</span>
                    {c.showPrices && <span className="block">{priceText(s.price, locale)}</span>}
                  </span>
                </Card>
              </li>
            ))}
        </ul>
      </>
    ),
    time: (
      <div className="space-y-6">
        {branches.length > 1 && (
          <div role="group" aria-label={ar ? "الفرع" : "Branch"} className="flex flex-wrap gap-2">
            {branches.map((b) => (
              <Choice
                key={b.id}
                on={b.id === branch?.id}
                radius={c.radius * 0.75}
                onPick={() => setBranchId(b.id)}
              >
                {t(b.name, locale)}
              </Choice>
            ))}
          </div>
        )}
        <div
          role="group"
          aria-label={ar ? "اليوم" : "Day"}
          className="grid grid-cols-4 gap-2 sm:grid-cols-7"
        >
          {days.map((d, i) => (
            <Choice
              key={i}
              on={i === day}
              radius={c.radius * 0.75}
              className="flex-col px-1 py-2.5"
              onPick={() => {
                setDay(i);
                setTime(null);
              }}
            >
              <span className="text-[length:var(--step-sm)]">
                {new Intl.DateTimeFormat(tag, { weekday: "short" }).format(d)}
              </span>
              <span className="site-heading text-[length:var(--step-2)] leading-none">
                {new Intl.DateTimeFormat(tag, { day: "numeric" }).format(d)}
              </span>
            </Choice>
          ))}
        </div>
        <div
          role="group"
          aria-label={ar ? "الساعة" : "Time"}
          className="grid grid-cols-3 gap-2 sm:grid-cols-4"
        >
          {SAMPLE_TIMES.map((value) => (
            <Choice
              key={value}
              on={value === time}
              radius={c.radius * 0.75}
              onPick={() => setTime(value)}
            >
              {timeText(value)}
            </Choice>
          ))}
        </div>
      </div>
    ),
    confirm: (
      <div className="space-y-6">
        {c.layout === "steps" && (
          <Summary steps={steps} answered={answered} branch={branch?.name} />
        )}
        {c.showNotes && (
          <label className="block">
            <span className="mb-1.5 block font-bold text-heading">
              {ar
                ? "شيء يعرفه الطبيب قبل الزيارة؟ (اختياري)"
                : "Anything the doctor should know? (optional)"}
            </span>
            <textarea
              rows={3}
              className="w-full border border-border bg-surface p-4 text-text outline-none focus-visible:ring-2 focus-visible:ring-ring"
              style={{ borderRadius: c.radius * 0.75 }}
            />
          </label>
        )}
        <p>
          {ar ? "تحتاج حسابًا لتأكيد الحجز. " : "You need an account to confirm. "}
          <A href="/login" className="font-bold text-brand-ink underline underline-offset-4">
            {ar ? "سجل دخولك" : "Sign in"}
          </A>{" "}
          {ar ? "أو" : "or"}{" "}
          <A href="/register" className="font-bold text-brand-ink underline underline-offset-4">
            {ar ? "أنشئ حسابًا" : "create one"}
          </A>
          .
        </p>
      </div>
    ),
  };

  const finish = (
    <FormButton radius={c.radius * 0.75} disabled={!ready} onClick={() => setDone(true)}>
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
          <p className="mb-8 mt-2 text-[length:var(--step-1)]">{t(c.doneText, locale)}</p>
          <Summary steps={steps} answered={answered} branch={branch?.name} />
          <FormButton
            look="outline"
            radius={c.radius * 0.75}
            className="mt-8"
            onClick={() => {
              setDone(false);
              setAt(0);
              setTime(null);
            }}
          >
            {ar ? "حجز موعد آخر" : "Book another visit"}
          </FormButton>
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
              {body[step]}
            </li>
          ))}
        </ol>
        <div className="mx-auto mt-10 max-w-3xl border-t border-border pt-8">
          {finish}
          {note && <p className="mt-4 text-muted-foreground">{note}</p>}
        </div>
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
            {body[step]}
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
            {at > 0 ? (
              <FormButton look="outline" radius={c.radius * 0.75} onClick={() => setAt(at - 1)}>
                {ar ? "رجوع" : "Back"}
              </FormButton>
            ) : (
              <span />
            )}
            {step === "confirm" ? (
              finish
            ) : (
              <FormButton
                radius={c.radius * 0.75}
                disabled={!answered[step]}
                onClick={() => setAt(at + 1)}
              >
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

interface Pick {
  on: boolean;
  radius: number;
  onPick: () => void;
  className?: string;
  children: ReactNode;
}

function Choice({ on, radius, onPick, className, children }: Pick) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onPick}
      className={cn(
        "flex min-h-11 items-center justify-center gap-1 border px-4 transition-colors [transition-duration:var(--motion-fast)]",
        on
          ? "border-primary bg-primary font-bold text-primary-foreground"
          : "border-border bg-surface text-text hover:bg-secondary",
        className
      )}
      style={{ borderRadius: radius }}
    >
      {children}
    </button>
  );
}

function Card({ on, radius, onPick, children }: Pick) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onPick}
      className={cn(
        "flex h-full min-h-[76px] w-full items-center gap-4 border bg-surface p-4 text-start text-text transition-[border-color,box-shadow] [transition-duration:var(--motion-fast)]",
        on
          ? "border-primary shadow-[inset_0_0_0_1px_hsl(var(--primary))]"
          : "border-border hover:border-primary"
      )}
      style={{ borderRadius: radius }}
    >
      {children}
      {on && <Check aria-hidden className="ms-auto size-5 shrink-0 text-brand-ink" />}
    </button>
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
      ar: "أرسلنا التفاصيل إلى واتساب. احضر قبل موعدك بعشر دقائق.",
      en: "We sent the details on WhatsApp. Please come ten minutes early.",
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
