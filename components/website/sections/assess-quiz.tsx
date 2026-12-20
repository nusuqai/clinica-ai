"use client";

import { Check, MessageCircle, RotateCcw } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { QuizQuestion } from "@/lib/website/fields";
import { whatsappLink } from "@/lib/website/links";
import { t, type L10n, type SiteData, type SiteService } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineComponent, type SectionProps } from "../define";
import { SiteButton } from "../parts";
import { useSite } from "../site-root";
import { Picture, serviceImage } from "./kit";
import {
  DoctorPhoto,
  NextSlot,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  formatNumber,
  formatUnit,
  priceText,
  sectionFields,
  specialtyOf,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  questions: QuizQuestion[];
  layout: "split" | "focus" | "chat";
  showPrice: boolean;
  resultLabel: L10n;
  note: L10n;
}

/** The service most answers point to; on a tie, the one that came up first. */
export function suggestService(
  questions: QuizQuestion[],
  answers: number[],
  data: SiteData
): SiteService | null {
  const votes = new Map<string, number>();
  answers.forEach((option, i) =>
    questions[i]?.options[option]?.serviceIds.forEach((id) =>
      votes.set(id, (votes.get(id) ?? 0) + 1)
    )
  );
  const ranked = [...votes]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => data.services.find((s) => s.id === id))
    .filter((s): s is SiteService => !!s);
  return ranked[0] ?? null;
}

/** The doctor of a specialty with the nearest free appointment. */
export function soonestDoctor(data: SiteData, specialtyId: string) {
  return data.doctors
    .filter((d) => d.specialtyId === specialtyId)
    .sort((a, b) => (a.nextSlotAt ?? "9999").localeCompare(b.nextSlotAt ?? "9999"))[0];
}

function QuizAssess({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const [answers, setAnswers] = useState<number[]>([]);
  const questions = c.questions.filter((q) => q.options.length > 0);
  if (!questions.length) return null;

  const at = answers.length;
  const done = at >= questions.length;
  const pick = (option: number) => setAnswers([...answers, option]);
  const back = () => setAnswers(answers.slice(0, -1));
  const restart = () => setAnswers([]);
  const chosen = answers.map((option, i) => ({
    question: t(questions[i].text, locale),
    answer: t(questions[i].options[option]?.label ?? { ar: "", en: "" }, locale),
  }));

  const progress = (
    <div className="mb-6">
      <p className="mb-2 text-[length:var(--step-sm)] text-muted-foreground">
        {done
          ? ar
            ? "انتهت الأسئلة"
            : "All done"
          : ar
            ? `السؤال ${formatNumber(at + 1, locale)} من ${formatNumber(questions.length, locale)}`
            : `Question ${at + 1} of ${questions.length}`}
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full origin-left rounded-full bg-primary transition-transform [transition-duration:var(--motion-slow)] rtl:origin-right"
          style={{ transform: `scaleX(${at / questions.length})` }}
        />
      </div>
    </div>
  );

  const options = (big = false) => (
    <div
      role="group"
      aria-label={t(questions[at].text, locale)}
      className={cn("grid gap-2.5", big && "sm:grid-cols-2")}
    >
      {questions[at].options.map((o, i) => (
        <button
          key={i}
          type="button"
          onClick={() => pick(i)}
          className={cn(
            "flex items-center gap-3 border border-border bg-surface text-start text-heading transition-colors [transition-duration:var(--motion-fast)] hover:border-primary hover:bg-secondary",
            big ? "min-h-20 px-6 text-[length:var(--step-1)] font-bold" : "min-h-14 px-5"
          )}
          style={{ borderRadius: c.radius * 0.75 }}
        >
          {t(o.label, locale)}
        </button>
      ))}
    </div>
  );

  const controls = at > 0 && (
    <div className="mt-6 flex gap-4">
      {!done && (
        <button type="button" onClick={back} className="min-h-11 font-bold hover:underline">
          {ar ? "السؤال السابق" : "Previous question"}
        </button>
      )}
      <button
        type="button"
        onClick={restart}
        className="inline-flex min-h-11 items-center gap-2 text-muted-foreground hover:underline"
      >
        <RotateCcw aria-hidden className="size-4" />
        {ar ? "ابدأ من جديد" : "Start again"}
      </button>
    </div>
  );

  const result = done && (
    <Result
      service={suggestService(questions, answers, data)}
      chosen={chosen}
      config={c}
      data={data}
    />
  );
  const note = t(c.note, locale) && (
    <p className="mt-6 text-[length:var(--step-sm)] text-muted-foreground">{t(c.note, locale)}</p>
  );
  const card = "border border-border bg-surface p-6 md:p-9";
  const round = { borderRadius: c.radius * 1.4 };

  return (
    <Section id="quiz" config={c}>
      {c.layout === "split" && (
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
          <div>
            <SectionHead
              config={{ ...c, align: "start" }}
              className="mb-6 md:mb-6 md:flex-col md:items-start"
            />
            {chosen.length > 0 && (
              <ol className="border-t border-border">
                {chosen.map((x, i) => (
                  <li key={i} className="site-fade flex gap-3 border-b border-border py-3">
                    <Check aria-hidden className="mt-1.5 size-4 shrink-0 text-brand-ink" />
                    <span>
                      <span className="block text-[length:var(--step-sm)] text-muted-foreground">
                        {x.question}
                      </span>
                      <span className="font-bold text-heading">{x.answer}</span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {note}
          </div>
          <div className={card} style={round}>
            {progress}
            <Question text={done ? "" : t(questions[at].text, locale)} step={at}>
              {done ? result : options()}
            </Question>
            {controls}
          </div>
        </div>
      )}

      {c.layout === "focus" && (
        <div className="mx-auto max-w-3xl">
          <SectionHead config={{ ...c, align: "center" }} />
          {progress}
          <Question text={done ? "" : t(questions[at].text, locale)} step={at} large>
            {done ? (
              <div className={card} style={round}>
                {result}
              </div>
            ) : (
              options(true)
            )}
          </Question>
          {controls}
          {note}
        </div>
      )}

      {c.layout === "chat" && (
        <div className="mx-auto max-w-2xl">
          <SectionHead config={{ ...c, align: "center" }} />
          <div className={cn(card, "space-y-4")} style={round}>
            {chosen.map((x, i) => (
              <div key={i} className="space-y-3">
                <Bubble radius={c.radius}>{x.question}</Bubble>
                <Bubble radius={c.radius} mine>
                  {x.answer}
                </Bubble>
              </div>
            ))}
            <div aria-live="polite" className="space-y-4">
              {done ? (
                result
              ) : (
                <div key={at} className="site-fade space-y-3">
                  <Bubble radius={c.radius}>{t(questions[at].text, locale)}</Bubble>
                  <div className="ps-6">{options()}</div>
                </div>
              )}
            </div>
            {controls}
          </div>
          {note}
        </div>
      )}
    </Section>
  );
}

function Question({
  text,
  step,
  large = false,
  children,
}: {
  text: string;
  step: number;
  large?: boolean;
  children: ReactNode;
}) {
  return (
    <div key={step} aria-live="polite" className="site-fade">
      {text && (
        <h3
          className={cn(
            "site-heading mb-5 text-heading",
            large ? "text-center text-[length:var(--step-4)]" : "text-[length:var(--step-2)]"
          )}
        >
          {text}
        </h3>
      )}
      {children}
    </div>
  );
}

function Bubble({
  mine = false,
  radius,
  children,
}: {
  mine?: boolean;
  radius: number;
  children: ReactNode;
}) {
  return (
    <p
      className={cn(
        "w-fit max-w-[85%] px-4 py-3",
        mine ? "ms-auto bg-primary font-bold text-primary-foreground" : "bg-secondary text-heading"
      )}
      style={{
        borderRadius: radius,
        ...(mine ? { borderEndEndRadius: 4 } : { borderEndStartRadius: 4 }),
      }}
    >
      {children}
    </p>
  );
}

/** The suggestion: a service, why, its doctor, and the nearest date. */
function Result({
  service,
  chosen,
  config: c,
  data,
}: {
  service: SiteService | null;
  chosen: { question: string; answer: string }[];
  config: Config;
  data: SiteData;
}) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const doctor = service && soonestDoctor(data, service.specialtyId);
  const summary = chosen.map((x) => `${x.question} ${x.answer}`).join("\n");
  const message = ar
    ? `مرحبًا، أجبت عن أسئلة الموقع:\n${summary}\n${service ? `الخدمة المقترحة: ${t(service.name, locale)}` : ""}`
    : `Hello, I answered the questions on your website:\n${summary}\n${service ? `Suggested service: ${t(service.name, locale)}` : ""}`;

  // Answers that point nowhere still end with a person, not a dead end.
  if (!service)
    return (
      <div className="space-y-5">
        <p className="text-[length:var(--step-1)]">
          {ar
            ? "إجاباتك تحتاج رأي طبيب. أرسلها لنا ونرشح لك الموعد المناسب."
            : "Your answers need a doctor's eye. Send them and we will suggest the right visit."}
        </p>
        <SiteButton href={whatsappLink(message)} radius={c.radius * 0.75} size="lg">
          <MessageCircle aria-hidden className="size-5" />
          {ar ? "أرسل إجاباتي" : "Send my answers"}
        </SiteButton>
      </div>
    );

  return (
    <div className="space-y-6">
      <div className="flex gap-5">
        <div
          className="hidden size-28 shrink-0 overflow-hidden sm:block"
          style={{ borderRadius: c.radius }}
        >
          <Picture
            src={serviceImage(data, service)}
            icon={specialtyOf(data, service.specialtyId)?.icon ?? ""}
          />
        </div>
        <div>
          <p className="font-bold text-brand-ink">{t(c.resultLabel, locale)}</p>
          <p className="site-heading text-[length:var(--step-3)] text-heading">
            {t(service.name, locale)}
          </p>
          <p>{t(service.description, locale)}</p>
          {c.showPrice && (
            <p className="mt-1 font-bold text-heading">
              {priceText(service.price, locale)}
              {service.durationMin && (
                <span className="ms-3 font-normal text-muted-foreground">
                  {formatUnit(service.durationMin, "minute", locale)}
                </span>
              )}
            </p>
          )}
        </div>
      </div>
      <p className="text-[length:var(--step-sm)] text-muted-foreground">
        {ar ? "لأنك اخترت: " : "Because you chose: "}
        {chosen.map((x) => x.answer).join(ar ? "، " : ", ")}
      </p>
      {doctor && (
        <div
          className="flex items-center gap-4 bg-secondary p-4"
          style={{ borderRadius: c.radius }}
        >
          <DoctorPhoto doctor={doctor} className="size-16 shrink-0 rounded-full" />
          <div className="leading-snug">
            <p className="site-heading text-[length:var(--step-1)] text-heading">
              {t(doctor.name, locale)}
            </p>
            <p className="text-[length:var(--step-sm)]">{t(doctor.title, locale)}</p>
            <NextSlot doctor={doctor} />
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <SiteButton href="#book" radius={c.radius * 0.75} size="lg">
          {ar ? "احجز أقرب موعد" : "Book the nearest visit"}
        </SiteButton>
        <SiteButton href={whatsappLink(message)} look="outline" radius={c.radius * 0.75} size="lg">
          <MessageCircle aria-hidden className="size-5" />
          {ar ? "أرسل إجاباتي" : "Send my answers"}
        </SiteButton>
      </div>
    </div>
  );
}

const option = (ar: string, en: string, ...serviceIds: string[]) => ({
  label: { ar, en },
  serviceIds,
});

export const quizAssess = defineComponent<Config>({
  id: "assess-quiz",
  category: "help",
  name: "تقييم يقترح الخدمة",
  description:
    "أسئلة قصيرة تنتهي بخدمة مقترحة وطبيبها وأقرب موعد. كل إجابة تُربط بخدمات من العيادة. اقتراح وليس تشخيصًا.",
  needs: "services",
  Component: QuizAssess,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "من أين تبدأ؟", en: "Where should you start?" },
    intro: {
      ar: "ثلاثة أسئلة، ونقترح عليك الخدمة والطبيب وأقرب موعد.",
      en: "Three questions, then a suggested service, doctor and nearest visit.",
    },
    background: { type: "tone", tone: "muted" },
    layout: "split",
    showPrice: true,
    resultLabel: { ar: "نقترح عليك", en: "We suggest" },
    note: {
      ar: "هذا اقتراح وليس تشخيصًا. الطبيب يؤكده بعد الكشف. للطوارئ اتصل بالإسعاف ١٢٣.",
      en: "This is a suggestion, not a diagnosis. The doctor confirms it. In an emergency call 123.",
    },
    questions: [
      {
        text: { ar: "ما أكثر شيء تريد علاجه؟", en: "What would you like to treat first?" },
        options: [
          option("أسناني", "My teeth", "scaling"),
          option("بشرتي", "My skin", "derma-visit"),
          option("شعر زائد", "Unwanted hair", "laser"),
          option("ألم في المفاصل", "Joint pain", "knee"),
        ],
      },
      {
        text: { ar: "ما الذي يصف حالتك أكثر؟", en: "What describes it best?" },
        options: [
          option("سن ناقص أو مكسور", "A missing or broken tooth", "implant", "implant"),
          option("لون أو شكل لا يعجبني", "A colour or look I dislike", "whitening", "peel"),
          option("ألم أو التهاب", "Pain or inflammation"),
          option("متابعة عادية", "A routine check"),
        ],
      },
      {
        text: { ar: "هل زرت طبيبًا لنفس الشيء من قبل؟", en: "Have you seen a doctor about it?" },
        options: [
          option("نعم، وأريد رأيًا آخر", "Yes, I want another opinion"),
          option("لا، أول مرة", "No, first time"),
        ],
      },
    ],
  },
  variants: [
    { id: "split", name: "سؤال وبجواره إجاباتك", config: {} },
    {
      id: "focus",
      name: "سؤال كبير في المنتصف",
      config: { layout: "focus", background: { type: "tone", tone: "gradient-soft" } },
    },
    {
      id: "chat",
      name: "على شكل محادثة",
      config: { layout: "chat", background: { type: "tone", tone: "surface" } },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "quiz",
      key: "questions",
      label: "الأسئلة",
      description: "اربط كل إجابة بالخدمات المناسبة. الخدمة الأكثر تكرارًا تظهر في النتيجة.",
      group: "content",
      max: 8,
    },
    { type: "text", key: "resultLabel", label: "سطر أعلى النتيجة", group: "content" },
    { type: "text", key: "note", label: "التنبيه الطبي", group: "content", multiline: true },
    { type: "boolean", key: "showPrice", label: "السعر في النتيجة", group: "content" },
    {
      type: "select",
      key: "layout",
      label: "الشكل",
      group: "layout",
      options: [
        { value: "split", label: "سؤال وبجواره إجاباتك" },
        { value: "focus", label: "سؤال كبير في المنتصف" },
        { value: "chat", label: "محادثة" },
      ],
    },
  ]),
});
