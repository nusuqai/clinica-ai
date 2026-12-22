"use client";

import { Check, RotateCcw } from "lucide-react";
import { useId } from "react";
import { SiteRoot } from "@/components/website/site-root";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { DEFAULT_TYPE, FONT_PAIRS, getFontPair, stepPx } from "@/lib/website/typography";
import type { Locale } from "@/lib/website/types";
import { NumberControl } from "./number-control";
import { useStudio } from "./studio-provider";

const SCALES = [
  { value: "1.2", label: "هادئ: فروق صغيرة" },
  { value: "1.25", label: "متوازن" },
  { value: "1.333", label: "بارز: عناوين كبيرة" },
  { value: "1.414", label: "درامي: عناوين ضخمة" },
];

const WEIGHTS = [
  { value: "auto", label: "وزن الخط المقترح" },
  { value: "400", label: "عادي" },
  { value: "500", label: "متوسط" },
  { value: "600", label: "شبه عريض" },
  { value: "700", label: "عريض" },
  { value: "800", label: "عريض جدًا" },
];

const SPECIMEN: { step: number; use: string; ar: string; en: string }[] = [
  { step: 6, use: "الجملة الافتتاحية", ar: "ابتسامة تليق بك", en: "A smile that suits you" },
  { step: 4, use: "عنوان قسم", ar: "اختر طبيبك وموعدك", en: "Choose your doctor and time" },
  {
    step: 2,
    use: "عنوان بطاقة",
    ar: "د. سارة محمود، طب الأسنان",
    en: "Dr. Sara Mahmoud, Dentistry",
  },
  {
    step: 1,
    use: "مقدمة",
    ar: "ثمانية تخصصات تحت سقف واحد.",
    en: "Eight specialties under one roof.",
  },
];

const PARAGRAPH = {
  ar: "تبدأ زيارتك الأولى بفحص شامل يستغرق ٣٠ دقيقة، ثم يشرح لك الطبيب الخطة والتكلفة قبل أي إجراء. يمكنك تغيير الموعد حتى ٢٤ ساعة قبل الزيارة.",
  en: "Your first visit starts with a 30-minute check-up. The doctor then explains the plan and its cost before any treatment. You can move your appointment up to 24 hours ahead.",
};

/** Choose a font pair and how strongly headings stand out. */
export function FontsWorkspace() {
  const { theme, setType, scheme } = useStudio();
  const { type } = theme;
  const pair = getFontPair(type.pairId);
  const id = useId();
  const changed =
    type.baseSize !== DEFAULT_TYPE.baseSize ||
    type.scale !== DEFAULT_TYPE.scale ||
    type.headingWeight !== null;

  return (
    <div className="flex flex-col lg:grid lg:h-full lg:grid-cols-[280px_minmax(0,1fr)_300px]">
      <nav
        aria-label="أزواج الخطوط"
        className="border-b border-border bg-card p-3 lg:overflow-y-auto lg:border-b-0 lg:border-e"
      >
        <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
          {FONT_PAIRS.map((p) => {
            const active = p.id === type.pairId;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setType({ ...type, pairId: p.id })}
                  className={cn(
                    "w-full rounded-xl px-3 py-2.5 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                    active ? "bg-muted" : "hover:bg-muted/60"
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span
                      className="text-xl leading-relaxed text-foreground"
                      style={{ fontFamily: `"${p.heading}"`, fontWeight: p.headingWeight }}
                    >
                      {p.name.ar}
                    </span>
                    {active && <Check className="size-4 shrink-0 text-primary" />}
                  </span>
                  <span className="block font-sans text-xs text-muted-foreground" dir="ltr">
                    {p.name.en}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <section aria-label="الخطوط على نصوص الموقع" className="min-w-0 lg:overflow-y-auto">
        {(["ar", "en"] as Locale[]).map((locale) => (
          <SiteRoot key={locale} theme={theme} locale={locale} scheme={scheme}>
            <div
              data-tone={locale === "ar" ? "surface" : "page"}
              className="space-y-7 px-6 py-10 md:px-10"
            >
              {SPECIMEN.map((row) => (
                <div key={row.step}>
                  <p
                    className="site-heading text-heading"
                    style={{ fontSize: `var(--step-${row.step})` }}
                  >
                    {row[locale]}
                  </p>
                  {locale === "ar" && (
                    <p className="text-[length:var(--step-sm)] text-muted-foreground">
                      {row.use}: {Math.round(stepPx(type, row.step))} بكسل
                    </p>
                  )}
                </div>
              ))}
              <p className="max-w-[62ch]">{PARAGRAPH[locale]}</p>
            </div>
          </SiteRoot>
        ))}
      </section>

      <aside
        aria-label="إعدادات الخطوط"
        className="space-y-6 border-t border-border bg-card p-4 lg:overflow-y-auto lg:border-s lg:border-t-0"
      >
        <div>
          <h2 className="font-heading text-base font-bold text-foreground">{pair.name.ar}</h2>
          <p className="mt-1 font-sans text-[13px] leading-relaxed text-muted-foreground">
            {pair.description}
          </p>
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${id}-size`} className="font-sans text-sm font-medium">
            حجم النص العادي
          </label>
          <NumberControl
            id={`${id}-size`}
            label="حجم النص العادي"
            value={type.baseSize}
            onChange={(baseSize) => setType({ ...type, baseSize })}
            min={14}
            max={20}
            unit="px"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${id}-scale`} className="font-sans text-sm font-medium">
            حجم العناوين مقارنة بالنص
          </label>
          <Select
            dir="rtl"
            value={String(type.scale)}
            onValueChange={(v) => setType({ ...type, scale: Number(v) })}
          >
            <SelectTrigger id={`${id}-scale`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SCALES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${id}-weight`} className="font-sans text-sm font-medium">
            وزن العناوين
          </label>
          <Select
            dir="rtl"
            value={type.headingWeight === null ? "auto" : String(type.headingWeight)}
            onValueChange={(v) =>
              setType({ ...type, headingWeight: v === "auto" ? null : Number(v) })
            }
          >
            <SelectTrigger id={`${id}-weight`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WEIGHTS.map((w) => (
                <SelectItem key={w.value} value={w.value}>
                  {w.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          variant="outline"
          className="w-full"
          disabled={!changed}
          onClick={() => setType({ ...DEFAULT_TYPE, pairId: type.pairId })}
        >
          <RotateCcw />
          إرجاع الأحجام الأصلية
        </Button>
      </aside>
    </div>
  );
}
