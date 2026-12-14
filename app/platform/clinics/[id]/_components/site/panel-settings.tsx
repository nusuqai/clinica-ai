"use client";

import { Switch } from "@/components/ui/switch";
import {
  FOOTER_VARIANTS,
  HEADER_VARIANTS,
  LOCALES,
  type Locale,
  type SiteDocument,
} from "@/lib/site/schema";
import { ChoiceSelect, Field, ImageUpload, LTextInput } from "./fields";

// Site-wide settings: languages, the name shown, prices, header and footer
// layouts, and what search engines and link previews read.

const LOCALE_LABEL: Record<Locale, string> = { ar: "العربية", en: "English" };
const HEADER_LABEL = { bar: "شريط كامل العرض", floating: "عائم", stacked: "من صفّين" } as const;
const FOOTER_LABEL = {
  columns: "أعمدة",
  minimal: "مختصر",
  wordmark: "اسم العيادة كبيراً",
} as const;

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-heading text-sm font-semibold text-foreground">{title}</h3>
      {children}
    </section>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="font-sans text-xs font-medium text-foreground">
        {label}
        {hint && <span className="block font-normal text-muted-foreground">{hint}</span>}
      </span>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </label>
  );
}

export function SettingsPanel({
  doc,
  clinicId,
  clinicName,
  onChange,
}: {
  doc: SiteDocument;
  clinicId: string;
  clinicName: string;
  onChange: (change: Partial<SiteDocument>) => void;
}) {
  const { enabled } = doc.locales;

  function toggleLocale(locale: Locale, on: boolean) {
    const next = LOCALES.filter((l) => (l === locale ? on : enabled.includes(l)));
    if (next.length === 0) return;
    onChange({
      locales: {
        enabled: next,
        default: next.includes(doc.locales.default) ? doc.locales.default : next[0],
      },
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Group title="اللغات">
        {LOCALES.map((locale) => (
          <ToggleRow
            key={locale}
            label={LOCALE_LABEL[locale]}
            checked={enabled.includes(locale)}
            // A site always has at least one language.
            disabled={enabled.length === 1 && enabled[0] === locale}
            onChange={(on) => toggleLocale(locale, on)}
          />
        ))}
        {enabled.length > 1 && (
          <Field label="اللغة الرئيسية" hint="تظهر على عنوان الموقع مباشرة">
            <ChoiceSelect
              value={doc.locales.default}
              onChange={(value) =>
                onChange({ locales: { ...doc.locales, default: value as Locale } })
              }
              options={enabled.map((l) => ({ value: l, label: LOCALE_LABEL[l] }))}
            />
          </Field>
        )}
        {enabled.includes("en") && (
          <p className="font-sans text-[11px] leading-relaxed text-muted-foreground">
            أسماء الخدمات والأطباء والفروع تُعرض كما هي مسجّلة في بيانات العيادة. الحجز والمحادثة
            بالعربية في كل اللغات حالياً.
          </p>
        )}
      </Group>

      <Group title="الاسم والأسعار">
        <Field label="اسم العيادة في الموقع" hint={`الافتراضي: ${clinicName}`}>
          <LTextInput
            value={doc.brand.name}
            onChange={(name) => onChange({ brand: { ...doc.brand, name } })}
            locales={enabled}
          />
        </Field>
        <Field label="وصف مختصر" hint="سطر واحد عن العيادة">
          <LTextInput
            value={doc.brand.tagline}
            onChange={(tagline) => onChange({ brand: { ...doc.brand, tagline } })}
            locales={enabled}
          />
        </Field>
        <ToggleRow
          label="إظهار الأسعار"
          hint="للخدمات والباقات والعروض"
          checked={doc.settings.showPrices}
          onChange={(showPrices) => onChange({ settings: { ...doc.settings, showPrices } })}
        />
      </Group>

      <Group title="الرأس والتذييل">
        <Field label="شكل الرأس">
          <ChoiceSelect
            value={doc.header.variant}
            onChange={(variant) =>
              onChange({
                header: { ...doc.header, variant: variant as SiteDocument["header"]["variant"] },
              })
            }
            options={HEADER_VARIANTS.map((v) => ({ value: v, label: HEADER_LABEL[v] }))}
          />
        </Field>
        <Field label="شكل التذييل">
          <ChoiceSelect
            value={doc.footer.variant}
            onChange={(variant) =>
              onChange({
                footer: { ...doc.footer, variant: variant as SiteDocument["footer"]["variant"] },
              })
            }
            options={FOOTER_VARIANTS.map((v) => ({ value: v, label: FOOTER_LABEL[v] }))}
          />
        </Field>
        <Field label="سطر في التذييل" hint="اختياري">
          <LTextInput
            value={doc.footer.note}
            onChange={(note) => onChange({ footer: { ...doc.footer, note } })}
            locales={enabled}
          />
        </Field>
      </Group>

      <Group title="محركات البحث والمشاركة">
        <Field label="عنوان الصفحة" hint="يُترك فارغاً لاسم العيادة">
          <LTextInput
            value={doc.seo.title}
            onChange={(title) => onChange({ seo: { ...doc.seo, title } })}
            locales={enabled}
          />
        </Field>
        <Field label="الوصف" hint="حتى 160 حرفاً تقريباً">
          <LTextInput
            value={doc.seo.description}
            onChange={(description) => onChange({ seo: { ...doc.seo, description } })}
            locales={enabled}
            long
          />
        </Field>
        <Field label="صورة المشاركة" hint="تظهر عند إرسال الرابط">
          <ImageUpload
            clinicId={clinicId}
            url={doc.seo.ogImageUrl}
            onChange={(image) => onChange({ seo: { ...doc.seo, ogImageUrl: image?.url ?? null } })}
          />
        </Field>
        <ToggleRow
          label="إخفاء الموقع عن محركات البحث"
          checked={doc.seo.noindex}
          onChange={(noindex) => onChange({ seo: { ...doc.seo, noindex } })}
        />
      </Group>
    </div>
  );
}
