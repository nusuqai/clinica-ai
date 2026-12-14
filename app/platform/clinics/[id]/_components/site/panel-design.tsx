"use client";

import { useState } from "react";
import { AlertTriangle, Check, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { isHex } from "@/lib/site/color";
import { FONT_PAIRS, FONT_PAIR_KEYS } from "@/lib/site/font-pairs";
import {
  BUTTON_SHAPES,
  DENSITIES,
  MOTIONS,
  RADII,
  type SiteDocument,
  type SiteTheme,
} from "@/lib/site/schema";
import type { SiteClinicKind } from "@/lib/site/sections";
import { templateFor, templatesFor, type SiteTemplate } from "@/lib/site/templates";
import { themeContrastIssues } from "@/lib/site/theme";
import { ChoiceSelect, Field } from "./fields";

// The site's look: which template it follows, and its design system — colours,
// typefaces, corner radius, spacing, button shape and motion.

type ColorKey = keyof SiteTheme["colors"];

const COLORS: { key: ColorKey; label: string; hint: string }[] = [
  { key: "primary", label: "الأساسي", hint: "الأزرار والمساحات القوية" },
  { key: "accent", label: "التمييز", hint: "اللمسات الصغيرة والعروض" },
  { key: "background", label: "الخلفية", hint: "لون الصفحة" },
  { key: "surface", label: "البطاقات", hint: "المساحات المرفوعة" },
  { key: "ink", label: "النص", hint: "لون القراءة" },
  { key: "heading", label: "العناوين", hint: "اختياري" },
];

const RADIUS_LABEL = { none: "حاد", sm: "خفيف", md: "متوسط", lg: "ناعم", xl: "دائري" } as const;
const DENSITY_LABEL = { compact: "مضغوط", regular: "متوازن", airy: "واسع" } as const;
const SHAPE_LABEL = { square: "مربع", soft: "ناعم", pill: "كبسولة" } as const;
const MOTION_LABEL = { none: "بدون", subtle: "هادئة", expressive: "واضحة" } as const;

function Segmented<T extends string>({
  value,
  options,
  labels,
  onChange,
  label,
}: {
  value: T;
  options: readonly T[];
  labels: Record<T, string>;
  onChange: (next: T) => void;
  label: string;
}) {
  return (
    <ToggleGroup
      type="single"
      size="sm"
      aria-label={label}
      value={value}
      onValueChange={(next) => next && onChange(next as T)}
      className="justify-stretch rounded-lg border border-border bg-muted/40 p-0.5"
    >
      {options.map((o) => (
        <ToggleGroupItem
          key={o}
          value={o}
          className="h-7 flex-1 rounded-md px-1 text-xs data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm"
        >
          {labels[o]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function ColorField({
  label,
  hint,
  value,
  optional,
  onChange,
}: {
  label: string;
  hint: string;
  value: string | undefined;
  optional?: boolean;
  onChange: (next: string | undefined) => void;
}) {
  const [text, setText] = useState(value ?? "");
  const [seen, setSeen] = useState(value);
  // Follow the value when it changes from outside (template switch, the picker).
  if (seen !== value) {
    setSeen(value);
    setText(value ?? "");
  }
  return (
    <div className="flex items-center gap-2.5">
      <label
        className="relative h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-black/15"
        style={{ background: value ?? "transparent" }}
      >
        <input
          type="color"
          aria-label={label}
          value={value ?? "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>
      <div className="min-w-0 flex-1">
        <p className="font-sans text-xs font-medium text-foreground">{label}</p>
        <p className="truncate font-sans text-[11px] text-muted-foreground">{hint}</p>
      </div>
      <Input
        dir="ltr"
        value={text}
        placeholder={optional ? "تلقائي" : "#000000"}
        aria-label={`${label} (hex)`}
        onChange={(e) => {
          const next = e.target.value.trim();
          setText(next);
          if (isHex(next)) onChange(next);
          else if (optional && next === "") onChange(undefined);
        }}
        className="h-8 w-[5.5rem] px-2 font-mono text-xs uppercase"
      />
    </div>
  );
}

function Swatches({ template }: { template: SiteTemplate }) {
  const c = template.theme.colors;
  return (
    <span className="flex h-9 w-full overflow-hidden rounded-lg border border-black/10">
      {[c.background, c.surface, c.primary, c.accent].map((color, i) => (
        <span key={i} className="flex-1" style={{ background: color }} />
      ))}
    </span>
  );
}

export function TemplateCards({
  kind,
  selected,
  onSelect,
}: {
  kind: SiteClinicKind;
  selected: string | null;
  onSelect: (key: string) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {templatesFor(kind).map((template) => (
        <button
          key={template.key}
          type="button"
          aria-pressed={selected === template.key}
          onClick={() => onSelect(template.key)}
          className={cn(
            "flex flex-col gap-3 rounded-xl border p-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
            selected === template.key
              ? "border-primary bg-primary/5"
              : "border-border hover:bg-muted"
          )}
        >
          <Swatches template={template} />
          <span>
            <span className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground">
              {template.label}
              {selected === template.key && <Check className="h-4 w-4 text-primary" />}
            </span>
            <span className="mt-1 block font-sans text-xs leading-relaxed text-muted-foreground">
              {template.description}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

export function DesignPanel({
  doc,
  kind,
  switching,
  onTheme,
  onMotion,
  onSwitchTemplate,
}: {
  doc: SiteDocument;
  kind: SiteClinicKind;
  switching: boolean;
  onTheme: (theme: SiteTheme) => void;
  onMotion: (motion: SiteDocument["settings"]["motion"]) => void;
  onSwitchTemplate: (key: string) => Promise<boolean>;
}) {
  const [picking, setPicking] = useState(false);
  const [choice, setChoice] = useState(doc.templateKey);
  const theme = doc.theme;
  const issues = themeContrastIssues(theme);
  const template = templateFor(doc.templateKey);
  const setColor = (key: ColorKey, value: string | undefined) => {
    const colors = { ...theme.colors, [key]: value };
    if (value === undefined) delete colors[key];
    onTheme({ ...theme, colors: colors as SiteTheme["colors"] });
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h3 className="font-heading text-sm font-semibold text-foreground">القالب</h3>
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
          <div className="min-w-0">
            <p className="font-sans text-[13px] font-semibold text-foreground">
              {template?.label ?? doc.templateKey}
            </p>
            <p className="truncate font-sans text-[11px] text-muted-foreground">
              {template?.description}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setChoice(doc.templateKey);
              setPicking(true);
            }}
          >
            تغيير
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-sm font-semibold text-foreground">الألوان</h3>
          <ToggleGroup
            type="single"
            size="sm"
            aria-label="وضع الموقع"
            value={theme.mode}
            onValueChange={(mode) => mode && onTheme({ ...theme, mode: mode as SiteTheme["mode"] })}
            className="rounded-lg border border-border bg-muted/40 p-0.5"
          >
            <ToggleGroupItem
              value="light"
              aria-label="فاتح"
              className="h-7 min-w-8 rounded-md px-2 data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm"
            >
              <Sun />
            </ToggleGroupItem>
            <ToggleGroupItem
              value="dark"
              aria-label="داكن"
              className="h-7 min-w-8 rounded-md px-2 data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm"
            >
              <Moon />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="flex flex-col gap-2.5">
          {COLORS.map((c) => (
            <ColorField
              key={c.key}
              label={c.label}
              hint={c.hint}
              value={theme.colors[c.key]}
              optional={c.key === "heading"}
              onChange={(value) => setColor(c.key, value)}
            />
          ))}
        </div>
        {issues.length > 0 && (
          <ul className="flex flex-col gap-1.5 rounded-xl border border-amber-300/70 bg-amber-50 p-3">
            {issues.map((issue, i) => (
              <li key={i} className="flex gap-2 font-sans text-xs leading-relaxed text-amber-900">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  تباين ضعيف: {issue.pair}{" "}
                  <span dir="ltr" className="tabular-nums opacity-70">
                    ({issue.ratio.toFixed(1)}:1 من {issue.min}:1)
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="font-heading text-sm font-semibold text-foreground">الخطوط والشكل</h3>
        <Field label="الخطوط" hint={FONT_PAIRS[theme.fontPair].note}>
          <ChoiceSelect
            value={theme.fontPair}
            onChange={(fontPair) =>
              onTheme({ ...theme, fontPair: fontPair as SiteTheme["fontPair"] })
            }
            options={FONT_PAIR_KEYS.map((key) => ({ value: key, label: FONT_PAIRS[key].label }))}
          />
        </Field>
        <Field label="استدارة الزوايا">
          <Segmented
            label="استدارة الزوايا"
            value={theme.radius}
            options={RADII}
            labels={RADIUS_LABEL}
            onChange={(radius) => onTheme({ ...theme, radius })}
          />
        </Field>
        <Field label="شكل الأزرار">
          <Segmented
            label="شكل الأزرار"
            value={theme.buttonShape}
            options={BUTTON_SHAPES}
            labels={SHAPE_LABEL}
            onChange={(buttonShape) => onTheme({ ...theme, buttonShape })}
          />
        </Field>
        <Field label="المسافات بين الأقسام">
          <Segmented
            label="المسافات بين الأقسام"
            value={theme.density}
            options={DENSITIES}
            labels={DENSITY_LABEL}
            onChange={(density) => onTheme({ ...theme, density })}
          />
        </Field>
        <Field label="الحركة عند التمرير">
          <Segmented
            label="الحركة عند التمرير"
            value={doc.settings.motion}
            options={MOTIONS}
            labels={MOTION_LABEL}
            onChange={onMotion}
          />
        </Field>
      </section>

      <Dialog open={picking} onOpenChange={setPicking}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>تغيير القالب</DialogTitle>
            <DialogDescription>
              يتغيّر الشكل والألوان وترتيب الأقسام، ويبقى كل ما كتبته في الأقسام كما هو.
            </DialogDescription>
          </DialogHeader>
          <TemplateCards kind={kind} selected={choice} onSelect={setChoice} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPicking(false)}>
              إلغاء
            </Button>
            <Button
              type="button"
              loading={switching}
              disabled={choice === doc.templateKey}
              onClick={async () => {
                if (await onSwitchTemplate(choice)) setPicking(false);
              }}
            >
              استخدام هذا القالب
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
