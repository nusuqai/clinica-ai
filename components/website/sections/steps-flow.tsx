"use client";

import { useEffect, useRef, useState } from "react";
import type { ActionItem } from "@/lib/website/fields";
import { t, type L10n } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { Slider } from "../carousel";
import { rise } from "../parts";
import { useSite } from "../site-root";
import { Actions } from "./kit";
import {
  Photo,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  formatNumber,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Step {
  marker: L10n;
  title: L10n;
  text: L10n;
  image: string | null;
}

interface Config extends SectionConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  items: Step[];
  layout: "line" | "zigzag" | "stages" | "slider" | "blocks";
  numbered: boolean;
  actions: ActionItem[];
}

function FlowSteps({ config: c }: SectionProps<Config>) {
  const { locale } = useSite();
  const [stage, setStage] = useState(0);
  if (!c.items.length) return null;
  const at = Math.min(stage, c.items.length - 1);
  const marker = (s: Step, i: number) =>
    t(s.marker, locale) || (c.numbered ? formatNumber(i + 1, locale) : "");
  const words = (s: Step, large = false) => (
    <>
      <h3
        className={cn(
          "site-heading text-heading",
          large ? "text-[length:var(--step-3)]" : "text-[length:var(--step-2)]"
        )}
      >
        {t(s.title, locale)}
      </h3>
      <p className={cn("mt-2 max-w-lg", large && "text-[length:var(--step-1)]")}>
        {t(s.text, locale)}
      </p>
    </>
  );

  return (
    <Section id="steps" config={c}>
      <SectionHead config={c} />

      {c.layout === "line" && (
        <Progress>
          <ol className="space-y-12">
            {c.items.map((s, i) => (
              <li key={i} className="site-rise relative ps-14 md:ps-20" style={rise(i)}>
                <Dot>{marker(s, i)}</Dot>
                <div className={cn(s.image && "grid gap-6 md:grid-cols-[1fr_260px] md:gap-12")}>
                  <div>{words(s, true)}</div>
                  {s.image && (
                    <Frame
                      view={c.imageView}
                      className="aspect-[4/3] overflow-hidden"
                      style={{ borderRadius: c.radius }}
                    >
                      <Photo src={s.image} position="50% 25%" />
                    </Frame>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Progress>
      )}

      {c.layout === "zigzag" && (
        <Progress centered>
          <ol className="space-y-12 lg:space-y-20">
            {c.items.map((s, i) => (
              <li
                key={i}
                className="site-rise relative grid gap-5 ps-14 lg:grid-cols-2 lg:gap-28 lg:ps-0"
                style={rise(i)}
              >
                <Dot centered>{marker(s, i)}</Dot>
                <div className={cn("self-center", i % 2 === 1 && "lg:order-2")}>
                  {words(s, true)}
                </div>
                {s.image ? (
                  <Frame
                    view={c.imageView}
                    className="aspect-[16/10] overflow-hidden"
                    style={{ borderRadius: c.radius }}
                  >
                    <Photo src={s.image} position="50% 25%" />
                  </Frame>
                ) : (
                  <span className="hidden lg:block" />
                )}
              </li>
            ))}
          </ol>
        </Progress>
      )}

      {c.layout === "stages" && (
        <div className="site-rise" style={rise(1)}>
          <div
            role="group"
            aria-label={t(c.heading, locale)}
            className="site-slider -mx-5 flex gap-2 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0"
          >
            {c.items.map((s, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={i === at}
                onClick={() => setStage(i)}
                className={cn(
                  "flex min-h-14 min-w-[180px] flex-1 items-center gap-3 px-5 text-start font-bold transition-colors [transition-duration:var(--motion-fast)]",
                  i === at
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-heading hover:bg-border"
                )}
                style={{ borderRadius: c.radius * 0.75 }}
              >
                <span className="tabular-nums opacity-75">{marker(s, i)}</span>
                {t(s.title, locale)}
              </button>
            ))}
          </div>
          <div
            key={at}
            aria-live="polite"
            className={cn(
              "site-fade mt-6 grid items-center gap-8 border border-border bg-surface p-6 md:p-10",
              c.items[at].image && "lg:grid-cols-2 lg:gap-14"
            )}
            style={{ borderRadius: c.radius * 1.4 }}
          >
            <div>{words(c.items[at], true)}</div>
            {c.items[at].image && (
              <Frame
                view={c.imageView}
                className="aspect-[16/10] overflow-hidden"
                style={{ borderRadius: c.radius }}
              >
                <Photo src={c.items[at].image} position="50% 25%" />
              </Frame>
            )}
          </div>
        </div>
      )}

      {c.layout === "slider" && (
        <Slider label={t(c.heading, locale)} itemWidth="min(80vw, 360px)">
          {c.items.map((s, i) => (
            <div key={i}>
              {s.image && (
                <Frame
                  view={c.imageView}
                  className="mb-5 aspect-[4/3] overflow-hidden"
                  style={{ borderRadius: c.radius }}
                >
                  <Photo src={s.image} position="50% 25%" />
                </Frame>
              )}
              <p className="site-heading mb-1 text-[length:var(--step-4)] text-brand-ink">
                {marker(s, i)}
              </p>
              {words(s)}
            </div>
          ))}
        </Slider>
      )}

      {c.layout === "blocks" && (
        <ol
          className={cn(
            "grid gap-1.5 sm:grid-cols-2",
            c.items.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
          )}
        >
          {c.items.map((s, i) => (
            <li
              key={i}
              data-tone={(["surface", "primary", "accent", "muted"] as const)[i % 4]}
              className="site-rise flex min-h-[240px] flex-col justify-between gap-8 p-6 lg:p-8"
              style={{ ...rise(i), borderRadius: c.radius }}
            >
              <span className="site-heading text-[length:var(--step-3)] text-brand-ink">
                {marker(s, i)}
              </span>
              <div>{words(s)}</div>
            </li>
          ))}
        </ol>
      )}
      <Actions items={c.actions} radius={c.radius} className="mt-12" />
    </Section>
  );
}

/** The line beside the steps, filled as far as the visitor has read. */
function Progress({
  centered = false,
  children,
}: {
  centered?: boolean;
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const draw = () => {
      if (!box.current || !fill.current) return;
      const r = box.current.getBoundingClientRect();
      const read = (window.innerHeight * 0.6 - r.top) / r.height;
      fill.current.style.transform = `scaleY(${Math.min(1, Math.max(0, read))})`;
    };
    draw();
    window.addEventListener("scroll", draw, { passive: true });
    window.addEventListener("resize", draw);
    return () => {
      window.removeEventListener("scroll", draw);
      window.removeEventListener("resize", draw);
    };
  }, []);
  return (
    <div ref={box} className="relative">
      <div
        aria-hidden
        className={cn(
          "absolute bottom-2 start-[19px] top-2 w-0.5 bg-border md:start-[23px]",
          centered && "lg:start-[calc(50%-1px)]"
        )}
      >
        <div ref={fill} className="size-full origin-top bg-brand-ink" />
      </div>
      {children}
    </div>
  );
}

function Dot({ centered = false, children }: { centered?: boolean; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "absolute start-0 top-0 flex h-10 min-w-10 items-center justify-center rounded-full bg-primary px-2.5 font-bold tabular-nums text-primary-foreground md:h-12 md:min-w-12",
        centered &&
          "lg:start-1/2 lg:top-1/2 lg:-translate-y-1/2 lg:translate-x-[-50%] lg:rtl:translate-x-1/2"
      )}
    >
      {children}
    </span>
  );
}

const step = (
  ar: [string, string],
  en: [string, string],
  image: string | null = null,
  marker: L10n = { ar: "", en: "" }
): Step => ({
  marker,
  title: { ar: ar[0], en: en[0] },
  text: { ar: ar[1], en: en[1] },
  image,
});

const STORY: Step[] = [
  step(
    ["غرفة كشف واحدة", "فتحنا أول عيادة في المعادي بطبيبين وجهاز أشعة."],
    ["One exam room", "We opened in Maadi with two doctors and one scanner."],
    "/landing/summary-bg.jpg",
    { ar: "٢٠١٤", en: "2014" }
  ),
  step(
    ["فرع الشيخ زايد", "أضفنا الأطفال والعظام لأن عائلات كاملة كانت تأتي معًا."],
    ["Sheikh Zayed branch", "We added children and bones because whole families came together."],
    "/landing/doctor-female.jpg",
    { ar: "٢٠١٩", en: "2019" }
  ),
  step(
    ["مركز التجمع الخامس", "ثمانية تخصصات في مكان واحد، بنفس طريقة الكشف الأولى."],
    ["New Cairo center", "Eight specialties in one place, with the same unhurried visit."],
    "/landing/hero-suite.jpg",
    { ar: "٢٠٢٤", en: "2024" }
  ),
];

const BOOKING: Step[] = [
  step(
    ["تحجز", "من الموقع أو واتساب، وتجد الموعد والعنوان في حسابك."],
    ["You book", "Online or on WhatsApp, with a confirmation of time and address."]
  ),
  step(
    ["يفحصك الطبيب", "يسمع شكواك أولًا، ولا يطلب أشعة إلا إن لزمت."],
    ["You are examined", "The doctor listens first and orders scans only if needed."]
  ),
  step(
    ["تعرف الخطة والسعر", "خطة مكتوبة تأخذها معك، وتقرر وقتما تشاء."],
    ["You get the plan", "A written plan and price to take home and decide."]
  ),
  step(
    ["نتابعك", "نسأل عنك بعد العلاج ونذكرك بموعدك القادم."],
    ["We follow up", "We check on you and remind you of the next visit."]
  ),
];

export const flowSteps = defineDesign<Config>({
  id: "steps-flow",
  name: "خطوات أو قصة",
  description:
    "أي شيء له ترتيب: خطوات الحجز، مراحل العلاج، أو قصة العيادة بالسنوات. خط يمتلئ مع القراءة، أو مراحل، أو سلايدر.",
  Component: FlowSteps,
  defaults: {
    ...SECTION_DEFAULTS,
    imageView: {},
    heading: { ar: "قصتنا", en: "Our story" },
    intro: { ar: "كيف وصلنا إلى هنا.", en: "How we got here." },
    items: STORY,
    layout: "zigzag",
    numbered: true,
    actions: [],
  },
  variants: [
    { id: "story", name: "قصة بالسنوات", config: {} },
    {
      id: "line",
      name: "خط جانبي",
      config: {
        layout: "line",
        items: BOOKING,
        heading: { ar: "زيارتك خطوة بخطوة", en: "Your visit, step by step" },
        intro: { ar: "", en: "" },
        background: { type: "tone", tone: "surface" },
      },
    },
    {
      id: "stages",
      name: "مراحل العلاج",
      config: {
        layout: "stages",
        heading: { ar: "مراحل الزراعة", en: "Implant stages" },
        intro: { ar: "", en: "" },
        background: { type: "tone", tone: "gradient-deep" },
        items: [
          step(
            ["الأشعة والخطة", "أشعة ثلاثية الأبعاد تحدد مكان الزرعة قبل أي تدخل."],
            ["Scan and plan", "A 3D scan sets the position before anything starts."],
            "/landing/hero-suite.jpg"
          ),
          step(
            ["وضع الزرعة", "جلسة واحدة بتخدير موضعي، وتعود لعملك في اليوم التالي."],
            ["Placing the implant", "One visit under local anesthesia; back to work next day."],
            "/landing/doctor-male.jpg"
          ),
          step(
            ["التركيبة النهائية", "نركب السن بعد التئام العظم ونضبط لونه مع أسنانك."],
            ["The final crown", "Fitted after healing and matched to your teeth."],
            "/website-samples/smile-after.svg"
          ),
        ],
      },
    },
    {
      id: "slider",
      name: "سلايدر",
      config: { layout: "slider", background: { type: "tone", tone: "muted" } },
    },
    {
      id: "blocks",
      name: "مربعات ملونة",
      config: {
        layout: "blocks",
        items: BOOKING,
        heading: { ar: "أربع خطوات فقط", en: "Just four steps" },
        intro: { ar: "", en: "" },
      },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض صور الخطوات",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
    },
    {
      type: "items",
      key: "items",
      label: "الخطوات",
      group: "content",
      max: 10,
      itemFields: [
        { key: "title", label: "العنوان" },
        { key: "text", label: "الشرح", multiline: true },
        { key: "marker", label: "علامة مثل ٢٠١٩ (اختياري)" },
        { key: "image", label: "الصورة", type: "image" },
      ],
    },
    { type: "actions", key: "actions", label: "الأزرار", group: "content", max: 3 },
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "الشكل",
      group: "layout",
      options: [
        { value: "zigzag", label: "يمين ويسار بالتبادل" },
        { value: "line", label: "خط جانبي" },
        { value: "stages", label: "مراحل يختار بينها" },
        { value: "slider", label: "سلايدر" },
        { value: "blocks", label: "مربعات ملونة" },
      ],
    },
    {
      type: "boolean",
      key: "numbered",
      label: "ترقيم الخطوات",
      description: "يظهر الرقم عندما لا تكتب علامة.",
      group: "style",
    },
  ]),
});
