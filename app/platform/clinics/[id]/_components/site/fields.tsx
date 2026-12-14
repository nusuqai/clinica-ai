"use client";

import { useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ImageUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { DataSource, LText, Locale, SiteButton, SiteImage } from "@/lib/site/schema";
import type { FieldSpec, SourceEntity } from "@/lib/site/sections";
import { uploadSiteImage } from "./image-upload";

// The controls a section's content is edited with. One renderer per FieldSpec
// kind (lib/site/sections.ts), so a new section type needs no editor code.

/** What every field needs to know about the site being edited. */
export interface FieldContext {
  clinicId: string;
  /** Languages the site is written in; a text field shows one input per language. */
  locales: Locale[];
  /** The clinic's records a "source" field can pick from. */
  sources: Record<SourceEntity, { id: string; name: string }[]>;
  /** Sections of the page, for a button that scrolls to one. */
  sectionOptions: { id: string; label: string }[];
}

const LANG_TAG: Record<Locale, string> = { ar: "ع", en: "EN" };

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-sans text-xs font-medium text-foreground">{label}</span>
        {hint && <span className="font-sans text-[11px] text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

/** A text in each of the site's languages. */
export function LTextInput({
  value,
  onChange,
  locales,
  long,
  placeholder,
}: {
  value: LText | undefined;
  onChange: (next: LText) => void;
  locales: Locale[];
  long?: boolean;
  placeholder?: string;
}) {
  const Control = long ? Textarea : Input;
  return (
    <div className="flex flex-col gap-1.5">
      {locales.map((locale) => (
        <div key={locale} className="relative">
          <Control
            dir={locale === "ar" ? "rtl" : "ltr"}
            lang={locale}
            value={value?.[locale] ?? ""}
            placeholder={placeholder}
            onChange={(e) => onChange({ ...value, [locale]: e.target.value })}
            className={cn(
              "text-[13px]",
              long ? "min-h-[4.5rem] py-2" : "h-9",
              locales.length > 1 && (locale === "ar" ? "pl-9" : "pr-9")
            )}
          />
          {locales.length > 1 && (
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute top-2 font-sans text-[10px] font-semibold text-muted-foreground",
                locale === "ar" ? "left-2.5" : "right-2.5"
              )}
            >
              {LANG_TAG[locale]}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

export function ChoiceSelect({
  value,
  onChange,
  options,
  className,
}: {
  value: string;
  onChange: (next: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("h-9 text-[13px]", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Upload, replace or remove one picture. */
export function ImageUpload({
  clinicId,
  url,
  onChange,
  shape = "wide",
}: {
  clinicId: string;
  url: string | null;
  onChange: (image: { url: string; width: number; height: number } | null) => void;
  shape?: "wide" | "square";
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick(file: File) {
    setBusy(true);
    setError(null);
    const result = await uploadSiteImage(clinicId, file);
    setBusy(false);
    if (input.current) input.current.value = "";
    if (!result.ok) return setError(result.error);
    onChange(result);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "shrink-0 overflow-hidden rounded-lg border border-border bg-muted/50",
            shape === "square" ? "h-12 w-12" : "h-12 w-20"
          )}
        >
          {url && (
            // eslint-disable-next-line @next/next/no-img-element -- editor thumbnail
            <img src={url} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void pick(file);
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={busy}
          onClick={() => input.current?.click()}
        >
          <ImageUp />
          {url ? "تغيير" : "رفع صورة"}
        </Button>
        {url && (
          <Button
            type="button"
            variant="ghost-destructive"
            size="icon-sm"
            aria-label="إزالة الصورة"
            onClick={() => onChange(null)}
          >
            <Trash2 />
          </Button>
        )}
      </div>
      {error && <p className="font-sans text-xs text-red-600">{error}</p>}
    </div>
  );
}

function ImageField({
  ctx,
  value,
  onChange,
}: {
  ctx: FieldContext;
  value: SiteImage | null;
  onChange: (next: SiteImage | null) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <ImageUpload
        clinicId={ctx.clinicId}
        url={value?.url ?? null}
        onChange={(image) => onChange(image ? { ...image, alt: value?.alt ?? {} } : null)}
      />
      {value && (
        <LTextInput
          value={value.alt}
          onChange={(alt) => onChange({ ...value, alt })}
          locales={ctx.locales}
          placeholder="وصف الصورة لمن لا يراها"
        />
      )}
    </div>
  );
}

const ACTIONS: { value: SiteButton["action"]; label: string }[] = [
  { value: "book", label: "الحجز" },
  { value: "whatsapp", label: "واتساب" },
  { value: "call", label: "اتصال" },
  { value: "section", label: "قسم في الصفحة" },
  { value: "link", label: "رابط" },
];
const STYLES: { value: SiteButton["style"]; label: string }[] = [
  { value: "primary", label: "أساسي" },
  { value: "secondary", label: "ثانوي" },
  { value: "quiet", label: "نصي" },
];

/** Row controls shared by the list editors: move up, move down, remove. */
function RowTools({
  index,
  count,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="تحريك لأعلى"
        disabled={index === 0}
        onClick={() => onMove(index - 1)}
      >
        <ArrowUp />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="تحريك لأسفل"
        disabled={index === count - 1}
        onClick={() => onMove(index + 1)}
      >
        <ArrowDown />
      </Button>
      <Button
        type="button"
        variant="ghost-destructive"
        size="icon-sm"
        aria-label="حذف"
        onClick={onRemove}
      >
        <Trash2 />
      </Button>
    </div>
  );
}

export function moved<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function ButtonsField({
  ctx,
  value,
  onChange,
  max,
}: {
  ctx: FieldContext;
  value: SiteButton[];
  onChange: (next: SiteButton[]) => void;
  max: number;
}) {
  const set = (i: number, patch: Partial<SiteButton>) =>
    onChange(value.map((b, n) => (n === i ? { ...b, ...patch } : b)));
  return (
    <div className="flex flex-col gap-2">
      {value.map((button, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-lg border border-border p-2.5">
          <div className="flex items-center gap-2">
            <ChoiceSelect
              value={button.action}
              onChange={(action) =>
                set(i, { action: action as SiteButton["action"], target: undefined })
              }
              options={ACTIONS}
              className="flex-1"
            />
            <ChoiceSelect
              value={button.style}
              onChange={(style) => set(i, { style: style as SiteButton["style"] })}
              options={STYLES}
              className="w-24"
            />
            <RowTools
              index={i}
              count={value.length}
              onMove={(to) => onChange(moved(value, i, to))}
              onRemove={() => onChange(value.filter((_, n) => n !== i))}
            />
          </div>
          <LTextInput
            value={button.label}
            onChange={(label) => set(i, { label })}
            locales={ctx.locales}
            placeholder="نص الزر (يُترك فارغاً للنص الافتراضي)"
          />
          {button.action === "section" && (
            <ChoiceSelect
              value={button.target ?? ""}
              onChange={(target) => set(i, { target })}
              options={ctx.sectionOptions.map((s) => ({ value: s.id, label: s.label }))}
            />
          )}
          {button.action === "link" && (
            <Input
              dir="ltr"
              value={button.target ?? ""}
              placeholder="https://"
              onChange={(e) => set(i, { target: e.target.value })}
              className="h-9 text-[13px]"
            />
          )}
        </div>
      ))}
      {value.length < max && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => onChange([...value, { action: "book", style: "primary", label: {} }])}
        >
          <Plus />
          إضافة زر
        </Button>
      )}
    </div>
  );
}

function SourceField({
  options,
  value,
  onChange,
}: {
  options: { id: string; name: string }[];
  value: DataSource;
  onChange: (next: DataSource) => void;
}) {
  const picked = new Set(value.ids);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <ChoiceSelect
          value={value.mode}
          onChange={(mode) => onChange({ ...value, mode: mode as DataSource["mode"] })}
          options={[
            { value: "all", label: `كل المفعّل (${options.length})` },
            { value: "pick", label: "اختيار يدوي" },
          ]}
          className="flex-1"
        />
        <Input
          type="number"
          min={1}
          max={200}
          inputMode="numeric"
          aria-label="أقصى عدد"
          placeholder="الحد"
          value={value.limit ?? ""}
          onChange={(e) => {
            const n = Number(e.target.value);
            onChange({ ...value, limit: n >= 1 ? Math.min(200, Math.floor(n)) : undefined });
          }}
          className="h-9 w-20 text-[13px]"
        />
      </div>
      {value.mode === "pick" &&
        (options.length === 0 ? (
          <p className="font-sans text-xs text-muted-foreground">لا توجد عناصر مفعّلة بعد.</p>
        ) : (
          <ul className="max-h-56 overflow-y-auto rounded-lg border border-border p-1">
            {options.map((o) => (
              <li key={o.id}>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 font-sans text-[13px] hover:bg-muted">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[hsl(var(--primary))]"
                    checked={picked.has(o.id)}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        // Kept in the clinic's own order.
                        ids: options
                          .filter((x) => (x.id === o.id ? e.target.checked : picked.has(x.id)))
                          .map((x) => x.id),
                      })
                    }
                  />
                  <span className="truncate">{o.name}</span>
                </label>
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}

type Values = Record<string, unknown>;

function ListField({
  ctx,
  spec,
  value,
  onChange,
}: {
  ctx: FieldContext;
  spec: Extract<FieldSpec, { kind: "list" }>;
  value: Values[];
  onChange: (next: Values[]) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {value.map((item, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-lg border border-border p-2.5">
          <div className="flex items-center justify-between">
            <span className="font-sans text-[11px] font-medium text-muted-foreground">
              {spec.itemLabel} {i + 1}
            </span>
            <RowTools
              index={i}
              count={value.length}
              onMove={(to) => onChange(moved(value, i, to))}
              onRemove={() => onChange(value.filter((_, n) => n !== i))}
            />
          </div>
          <FieldList
            ctx={ctx}
            fields={spec.fields}
            values={item}
            onChange={(next) => onChange(value.map((v, n) => (n === i ? next : v)))}
          />
        </div>
      ))}
      {value.length < spec.max && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => onChange([...value, {}])}
        >
          <Plus />
          إضافة {spec.itemLabel}
        </Button>
      )}
    </div>
  );
}

function FieldControl({
  ctx,
  spec,
  value,
  onChange,
}: {
  ctx: FieldContext;
  spec: FieldSpec;
  value: unknown;
  onChange: (next: unknown) => void;
}) {
  switch (spec.kind) {
    case "text":
      return (
        <LTextInput
          value={value as LText | undefined}
          onChange={onChange}
          locales={ctx.locales}
          long={spec.long}
        />
      );
    case "plain":
      return (
        <Input
          value={(value as string | undefined) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 text-[13px]"
        />
      );
    case "toggle":
      return <Switch checked={value !== false} onCheckedChange={onChange} />;
    case "select":
      return (
        <ChoiceSelect
          value={(value as string | undefined) ?? spec.options[0].value}
          onChange={onChange}
          options={spec.options}
        />
      );
    case "image":
      return (
        <ImageField ctx={ctx} value={(value as SiteImage | null) ?? null} onChange={onChange} />
      );
    case "buttons":
      return (
        <ButtonsField
          ctx={ctx}
          value={(value as SiteButton[] | undefined) ?? []}
          onChange={onChange}
          max={spec.max}
        />
      );
    case "source":
      return (
        <SourceField
          options={ctx.sources[spec.entity]}
          value={(value as DataSource | undefined) ?? { mode: "all", ids: [] }}
          onChange={onChange}
        />
      );
    case "list":
      return (
        <ListField
          ctx={ctx}
          spec={spec}
          value={(value as Values[] | undefined) ?? []}
          onChange={onChange}
        />
      );
  }
}

/** The form for a set of fields (a section's content, or one item of a list). */
export function FieldList({
  ctx,
  fields,
  values,
  onChange,
}: {
  ctx: FieldContext;
  fields: FieldSpec[];
  values: Values;
  onChange: (next: Values) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      {fields
        .filter((f) => !f.showWhen || (values[f.showWhen.key] ?? undefined) === f.showWhen.equals)
        .map((spec) =>
          spec.kind === "toggle" ? (
            <label key={spec.key} className="flex items-center justify-between gap-3">
              <span className="font-sans text-xs font-medium text-foreground">
                {spec.label}
                {spec.hint && (
                  <span className="block font-normal text-muted-foreground">{spec.hint}</span>
                )}
              </span>
              <FieldControl
                ctx={ctx}
                spec={spec}
                value={values[spec.key]}
                onChange={(next) => onChange({ ...values, [spec.key]: next })}
              />
            </label>
          ) : (
            <Field key={spec.key} label={spec.label} hint={spec.hint}>
              <FieldControl
                ctx={ctx}
                spec={spec}
                value={values[spec.key]}
                onChange={(next) => onChange({ ...values, [spec.key]: next })}
              />
            </Field>
          )
        )}
    </div>
  );
}
