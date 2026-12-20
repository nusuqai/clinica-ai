"use client";

import { Minus, Plus } from "lucide-react";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import {
  formValuesToAnswers,
  isQuestionVisible,
  toFormValues,
  type HealthQuestionView,
} from "@/lib/health-profile";
import { previewBookingAction, type PreviewLine } from "@/server/actions/booking";
import {
  bookAppointmentAction,
  bookOrderAppointmentAction,
  myHealthProfileStatusAction,
  saveMyHealthAnswersAction,
} from "@/server/actions/patient";
import { formatMoney } from "../sections/shared";
import type { Ask, Free, FreeDay } from "./booking-source";
import { Choice } from "./choice";
import { FormButton, TextField } from "./form";

/**
 * The last step on a real website, for a signed-in patient: the exact price on
 * that day, a package to pay from, and the questions the clinic must ask
 * before a first visit. Arabic only, like the websites themselves for now.
 */
export function ConfirmBooking({
  ask,
  day,
  free,
  radius,
  notes,
  notesField,
  onBooked,
}: {
  ask: Ask;
  day: FreeDay;
  free: Free;
  radius: number;
  notes: string;
  notesField: ReactNode;
  onBooked: (orderNumber: number | null) => void;
}) {
  const [lines, setLines] = useState<PreviewLine[] | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [packages, setPackages] = useState<Record<string, string | null>>({});
  const [questions, setQuestions] = useState<HealthQuestionView[]>([]);
  const [asked, setAsked] = useState<Set<string>>(new Set());
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [booking, startBooking] = useTransition();

  const items = ask.serviceIds.map((id) => ({
    serviceId: id,
    quantity: quantities[id] ?? null,
    patientPackageId: packages[id] ?? null,
  }));
  const key = JSON.stringify([items, ask.doctorId, free.id]);

  useEffect(() => {
    let stale = false;
    previewBookingAction({
      doctorId: ask.doctorId,
      slotId: day.timed ? free.id : null,
      date: day.timed ? null : day.date,
      items,
    })
      .then((res) => {
        if (stale) return;
        setProblem(res.ok ? "" : res.error);
        if (!res.ok) return;
        setLines(res.lines);
        setTotal(res.estimatedTotal);
      })
      .catch(() => !stale && setProblem("تعذر حساب السعر. حاول مرة أخرى."));
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` is all of them
  }, [key]);

  // A first visit needs the clinic's required questions; the server checks again.
  useEffect(() => {
    myHealthProfileStatusAction()
      .then((status) => {
        if (!status.required) return;
        const missing = new Set(status.missingIds);
        setQuestions(status.questions);
        setAnswers(toFormValues(status.answers));
        setAsked(
          new Set(
            status.questions
              .filter((q) => missing.has(q.id) || (q.required && missing.has(q.parentId ?? "")))
              .map((q) => q.id)
          )
        );
      })
      .catch(() => {});
  }, []);

  const typed = formValuesToAnswers(questions, answers);
  const visible = questions.filter((q) => asked.has(q.id) && isQuestionVisible(q, typed));

  const book = () =>
    startBooking(async () => {
      setProblem("");
      try {
        if (visible.some((q) => q.required && !answers[q.id]?.trim()))
          return setProblem("أجب عن الأسئلة المطلوبة أولًا.");
        if (visible.length) {
          const saved = await saveMyHealthAnswersAction(
            Object.fromEntries(visible.map((q) => [q.id, answers[q.id] ?? null]))
          );
          if (!saved.ok) return setProblem(saved.error ?? "تعذر حفظ إجاباتك. حاول مرة أخرى.");
        }
        const res: { ok: boolean; error?: string; orderNumber?: number | null } = day.timed
          ? await bookAppointmentAction(free.id, notes || undefined, items)
          : await bookOrderAppointmentAction(
              ask.doctorId,
              day.date,
              notes || undefined,
              items,
              ask.branchId
            );
        if (res.ok) onBooked(res.orderNumber ?? null);
        else setProblem(res.error ?? "لم يكتمل الحجز. حاول مرة أخرى.");
      } catch {
        setProblem("انقطع الاتصال. راجع «حسابي» قبل أن تحجز مرة أخرى.");
      }
    });

  return (
    <div className="space-y-7">
      {lines && (
        <div>
          <ul className="border-t border-border">
            {lines.map((line) => (
              <li key={line.serviceId} className="space-y-3 border-b border-border py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
                  <span className="font-bold text-heading">{line.serviceName}</span>
                  <span className="text-end">{linePrice(line)}</span>
                </div>
                {line.unitLabel && (
                  <Stepper
                    label={line.unitLabel}
                    value={line.quantity}
                    radius={radius}
                    onChange={(n) => setQuantities((q) => ({ ...q, [line.serviceId]: n }))}
                  />
                )}
                {line.packages.length > 0 && (
                  <div
                    role="group"
                    aria-label={`طريقة دفع ${line.serviceName}`}
                    className="flex flex-wrap gap-2"
                  >
                    {[{ patientPackageId: null, name: "" }, ...line.packages].map((p) => (
                      <Choice
                        key={p.patientPackageId ?? "none"}
                        on={(packages[line.serviceId] ?? null) === p.patientPackageId}
                        radius={radius}
                        onPick={() =>
                          setPackages((all) => ({ ...all, [line.serviceId]: p.patientPackageId }))
                        }
                      >
                        {p.patientPackageId ? `من ${p.name}` : "الدفع في العيادة"}
                      </Choice>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
          {total !== null && (
            <p className="flex justify-between gap-5 pt-4 text-[length:var(--step-1)] font-bold text-heading">
              <span>الإجمالي المتوقع</span>
              <span>{total === 0 ? "مجانًا" : formatMoney(total, "ar")}</span>
            </p>
          )}
        </div>
      )}
      {visible.length > 0 && (
        <fieldset className="space-y-5">
          <legend className="site-heading mb-4 text-[length:var(--step-2)] text-heading">
            أسئلة قبل زيارتك الأولى
          </legend>
          {visible.map((q) => (
            <Question
              key={q.id}
              question={q}
              value={answers[q.id] ?? ""}
              radius={radius}
              onChange={(v) => setAnswers((all) => ({ ...all, [q.id]: v }))}
            />
          ))}
        </fieldset>
      )}
      {notesField}
      {problem && (
        <p role="alert" className="font-bold text-heading">
          {problem}
        </p>
      )}
      <FormButton radius={radius} disabled={booking || !lines} onClick={book}>
        {booking ? "جارٍ الحجز…" : "تأكيد الحجز"}
      </FormButton>
    </div>
  );
}

function linePrice(line: PreviewLine): ReactNode {
  if (line.patientPackageId) return "من باقتك";
  if (line.total === null)
    return line.priceMin !== null && line.priceMax !== null
      ? `من ${formatMoney(line.priceMin, "ar")} إلى ${formatMoney(line.priceMax, "ar")}`
      : "يحدد بعد الكشف";
  return (
    <>
      {line.offerLabel && <span className="me-3 text-brand-ink">{line.offerLabel}</span>}
      {line.total === 0 ? "مجانًا" : formatMoney(line.total, "ar")}
    </>
  );
}

function Stepper({
  label,
  value,
  radius,
  onChange,
}: {
  label: string;
  value: number;
  radius: number;
  onChange: (n: number) => void;
}) {
  const button =
    "flex size-11 items-center justify-center border border-border text-heading hover:bg-secondary disabled:opacity-40";
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        aria-label="أقل"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        className={button}
        style={{ borderRadius: radius }}
      >
        <Minus aria-hidden className="size-4" />
      </button>
      <span aria-live="polite" className="min-w-16 text-center tabular-nums">
        {value.toLocaleString("ar-EG")} {label}
      </span>
      <button
        type="button"
        aria-label="أكثر"
        onClick={() => onChange(value + 1)}
        className={button}
        style={{ borderRadius: radius }}
      >
        <Plus aria-hidden className="size-4" />
      </button>
    </div>
  );
}

function Question({
  question: q,
  value,
  radius,
  onChange,
}: {
  question: HealthQuestionView;
  value: string;
  radius: number;
  onChange: (value: string) => void;
}) {
  const label = `${q.label}${q.unit ? ` (${q.unit})` : ""}`;
  const options =
    q.type === "BOOLEAN"
      ? [
          { id: "true", label: "نعم" },
          { id: "false", label: "لا" },
        ]
      : q.type === "SELECT"
        ? q.options.filter((o) => !o.archived)
        : null;
  if (!options)
    return (
      <TextField
        label={label}
        hint={q.helpText ?? undefined}
        placeholder={q.placeholder ?? undefined}
        inputMode={q.type === "NUMBER" ? "decimal" : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        radius={radius}
      />
    );
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 font-bold text-heading">{label}</p>
      {q.helpText && <p className="mb-2 text-muted-foreground">{q.helpText}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Choice
            key={o.id}
            on={value === o.id}
            radius={radius}
            onPick={() => onChange(value === o.id ? "" : o.id)}
          >
            {o.label}
          </Choice>
        ))}
      </div>
    </div>
  );
}
