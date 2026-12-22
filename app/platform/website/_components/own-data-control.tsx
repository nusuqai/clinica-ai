"use client";

import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  CONTACT_FIELDS,
  IMAGES_MAX,
  RECORDS,
  copyOf,
  emptyRow,
  type ListKey,
  type RecordField,
} from "@/lib/website/records";
import {
  t,
  type DataKey,
  type L10n,
  type SiteData,
  type SitePrice,
  type SiteSection,
} from "@/lib/website/types";
import { useEditorScope } from "./editor-scope";
import { FoldingList, Labelled, LocalText, RecordsControl } from "./list-controls";
import { ImagesControl, MediaControl, Thumb } from "./media-control";
import { useStudio } from "./studio-provider";

type Row = Record<string, unknown>;
const EMPTY: L10n = { ar: "", en: "" };

/**
 * Where a section's content comes from: the clinic's records, which stay up to
 * date on their own, or content written for this section only.
 */
export function OwnDataControl({
  uses,
  section,
  data,
  onChange,
}: {
  uses: DataKey[];
  section: SiteSection;
  /** The clinic's data. */
  data: SiteData;
  onChange: (own: SiteSection["own"]) => void;
}) {
  const own = section.own;
  const shown = { ...data, ...own };
  const lists = uses.filter((k): k is ListKey => k !== "contact");
  const contact = uses.includes("contact");
  const set = (change: Partial<SiteData>) => onChange({ ...own, ...change });

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <p className="font-sans text-sm font-medium text-foreground">مصدر المحتوى</p>
        <ToggleGroup
          type="single"
          aria-label="مصدر المحتوى"
          value={own ? "own" : "clinic"}
          onValueChange={(next) =>
            next && onChange(next === "own" ? copyOf(uses, data) : undefined)
          }
          className="grid grid-cols-2 gap-0.5 rounded-lg bg-muted p-0.5"
        >
          {[
            { value: "clinic", label: "بيانات العيادة" },
            { value: "own", label: "محتوى خاص" },
          ].map((o) => (
            <ToggleGroupItem
              key={o.value}
              value={o.value}
              className="h-9 px-1 data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm"
            >
              {o.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <p className="font-sans text-xs leading-relaxed text-muted-foreground">
          {own
            ? "هذا القسم وحده يعرض ما تكتبه هنا. بدأنا بنسخة من بيانات العيادة، ولن تتحدث معها."
            : "يتحدث القسم وحده كلما تغيرت بيانات العيادة."}
        </p>
      </div>
      {own && (
        <div className="divide-y divide-border rounded-xl border border-border px-3">
          {contact && (
            <Fold title="بيانات التواصل" open={!lists.length}>
              <RecordFields
                fields={CONTACT_FIELDS}
                value={shown as unknown as Row}
                name="العيادة"
                onChange={(next) =>
                  set(
                    Object.fromEntries(
                      CONTACT_FIELDS.map((f) => [f.key, next[f.key]])
                    ) as Partial<SiteData>
                  )
                }
              />
            </Fold>
          )}
          {lists.map((key, i) => (
            <Fold
              key={key}
              title={`${RECORDS[key].label} (${shown[key].length})`}
              open={i === 0 && !contact}
            >
              <RecordList
                listKey={key}
                value={shown[key] as unknown as Row[]}
                onChange={(next) => set({ [key]: next })}
              />
            </Fold>
          ))}
        </div>
      )}
    </div>
  );
}

function Fold({
  title,
  open,
  children,
}: {
  title: string;
  open: boolean;
  children: React.ReactNode;
}) {
  return (
    <Collapsible defaultOpen={open}>
      <CollapsibleTrigger className="group flex h-11 w-full items-center justify-between rounded-lg font-sans text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30">
        {title}
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-3 pb-3">{children}</CollapsibleContent>
    </Collapsible>
  );
}

function RecordList({
  listKey,
  value,
  onChange,
}: {
  listKey: ListKey;
  value: Row[];
  onChange: (value: Row[]) => void;
}) {
  const { locale } = useStudio();
  const schema = RECORDS[listKey];
  const picture = schema.fields.find((f) => f.kind === "image" || f.kind === "images");
  return (
    <FoldingList
      value={value}
      max={60}
      noun={schema.noun}
      empty="القائمة فارغة، فلن يظهر القسم. أضف أول عنصر."
      titleOf={(row) => {
        const text = row.name ?? row.title ?? row.label ?? row.question ?? row.author;
        if (text) return t(text as L10n, locale);
        const source = schema.fields.find((f) => f.key === "source");
        return source?.kind === "select"
          ? (source.options.find((o) => o.value === row.source)?.label ?? "")
          : "";
      }}
      leadOf={
        picture
          ? (row) => (
              <Thumb
                kind="image"
                url={
                  ((v) => (Array.isArray(v) ? v[0] : v) ?? null)(row[picture.key]) as string | null
                }
                className="size-8 shrink-0 rounded-md"
              />
            )
          : undefined
      }
      create={() => ({ id: `own-${Date.now().toString(36)}`, ...schema.create() })}
      onChange={onChange}
    >
      {(row, i, update) => (
        <RecordFields
          fields={schema.fields}
          value={row}
          name={`${schema.noun} ${i + 1}`}
          onChange={update}
        />
      )}
    </FoldingList>
  );
}

export function RecordFields({
  fields,
  value,
  name,
  onChange,
}: {
  fields: RecordField[];
  value: Row;
  /** Tells two rows apart for a screen reader. */
  name: string;
  onChange: (value: Row) => void;
}) {
  return (
    <div className="space-y-3">
      {fields.map((f) => (
        <div key={f.key}>
          <Labelled label={f.label}>
            <FieldInput
              field={f}
              label={`${f.label}، ${name}`}
              value={value[f.key]}
              onChange={(next) => onChange({ ...value, [f.key]: next })}
            />
          </Labelled>
          {f.hint && (
            <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">{f.hint}</p>
          )}
        </div>
      ))}
    </div>
  );
}

function FieldInput({
  field: f,
  label,
  value,
  onChange,
}: {
  field: RecordField;
  label: string;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const { locale } = useStudio();
  const { data } = useEditorScope();

  switch (f.kind) {
    case "text":
      return (
        <LocalText
          label={label}
          multiline={f.multiline}
          value={(value as L10n | null) ?? EMPTY}
          onChange={(next) => onChange(f.optional && !next.ar && !next.en ? null : next)}
        />
      );
    case "plain": {
      const props = {
        dir: f.arabic ? "rtl" : "ltr",
        "aria-label": label,
        placeholder: f.placeholder,
        value: (value as string | null) ?? "",
        onChange: (e: { target: { value: string } }) =>
          onChange(e.target.value || (f.optional ? null : "")),
      };
      return f.multiline ? <Textarea rows={4} {...props} /> : <Input {...props} />;
    }
    case "number":
      return (
        <Input
          type="number"
          aria-label={label}
          min={f.min}
          max={f.max}
          step="any"
          value={(value as number | null) ?? ""}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (!e.target.value) onChange(f.optional ? null : f.min);
            else if (Number.isFinite(n)) onChange(Math.min(f.max, Math.max(0, n)));
          }}
        />
      );
    case "date":
      return (
        <Input
          type="date"
          aria-label={label}
          value={(value as string | null)?.slice(0, 10) ?? ""}
          // Runs until the end of that day.
          onChange={(e) => onChange(e.target.value ? `${e.target.value}T23:59:59` : null)}
        />
      );
    case "image":
      return (
        <MediaControl
          kind="image"
          label={label}
          value={value as string | null}
          onChange={onChange}
        />
      );
    case "images":
      return (
        <ImagesControl
          label={label}
          max={f.max ?? IMAGES_MAX}
          value={(value as string[] | null) ?? []}
          onChange={onChange}
        />
      );
    case "select":
      return (
        <Picker label={label} value={value as string} options={f.options} onChange={onChange} />
      );
    case "ref": {
      const options = (data[f.from] as { id: string; name?: L10n; title?: L10n }[]).map((r) => ({
        value: r.id,
        label: t(r.name ?? r.title ?? EMPTY, "ar"),
      }));
      return (
        <Picker
          label={label}
          value={(value as string | null) || "none"}
          options={f.emptyLabel ? [{ value: "none", label: f.emptyLabel }, ...options] : options}
          onChange={(next) => onChange(next === "none" ? null : next)}
        />
      );
    }
    case "refs":
      return (
        <RecordsControl
          from={f.from as Parameters<typeof RecordsControl>[0]["from"]}
          label={label}
          emptyText="لم تختر شيئًا بعد"
          value={value as string[]}
          onChange={onChange}
        />
      );
    case "lines":
      return (
        <LinesInput label={label} locale={locale} value={value as L10n[]} onChange={onChange} />
      );
    case "price":
      return <PriceInput label={label} value={value as SitePrice | null} onChange={onChange} />;
    case "rows":
      return (
        <FoldingList
          value={value as Row[]}
          max={12}
          noun={f.noun}
          empty="لا شيء بعد."
          titleOf={(row) => {
            const text = row.name ?? row.days;
            if (text) return t(text as L10n, locale);
            const first = f.fields[0];
            return first.kind === "select"
              ? (first.options.find((o) => o.value === row[first.key])?.label ?? "")
              : "";
          }}
          create={() => emptyRow(f.fields)}
          onChange={onChange}
        >
          {(row, i, update) => (
            <RecordFields
              fields={f.fields}
              value={row}
              name={`${f.noun} ${i + 1}`}
              onChange={update}
            />
          )}
        </FoldingList>
      );
  }
}

function Picker({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Select dir="rtl" value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label}>
        <SelectValue placeholder="اختر" />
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

/** A list of short texts, one on each line, in the language being edited. */
function LinesInput({
  label,
  locale,
  value,
  onChange,
}: {
  label: string;
  locale: "ar" | "en";
  value: L10n[];
  onChange: (value: L10n[]) => void;
}) {
  const other = locale === "ar" ? "en" : "ar";
  return (
    <LocalText
      label={label}
      multiline
      value={{ ...EMPTY, [locale]: value.map((x) => x[locale]).join("\n") }}
      onChange={(next) => {
        const lines = next[locale] ? next[locale].split("\n") : [];
        onChange(
          lines.map((line, i) => ({ ...EMPTY, [other]: value[i]?.[other] ?? "", [locale]: line }))
        );
      }}
    />
  );
}

const PRICE_TYPES = [
  { value: "later", label: "يحدد بعد الكشف" },
  { value: "fixed", label: "سعر ثابت" },
  { value: "from", label: "يبدأ من" },
  { value: "unit", label: "سعر الوحدة" },
  { value: "range", label: "من إلى" },
];

function PriceInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: SitePrice | null;
  onChange: (value: SitePrice | null) => void;
}) {
  const type =
    !value || (value.type === "after" && value.min === null)
      ? "later"
      : value.type === "after"
        ? "range"
        : value.type;
  const amount = (n: number, set: (n: number) => void, name: string) => (
    <Input
      type="number"
      min={0}
      aria-label={`${name}، ${label}`}
      value={n || ""}
      placeholder="0"
      onChange={(e) => set(Math.max(0, Number(e.target.value) || 0))}
    />
  );
  return (
    <div className="space-y-2">
      <Picker
        label={label}
        value={type}
        options={PRICE_TYPES}
        onChange={(next) => {
          const now = value && "amount" in value ? value.amount : 0;
          if (next === "later") onChange({ type: "after", min: null, max: null });
          else if (next === "range") onChange({ type: "after", min: now, max: now });
          else if (next === "unit")
            onChange({ type: "unit", amount: now, unit: { ar: "الوحدة", en: "unit" } });
          else onChange({ type: next as "fixed" | "from", amount: now });
        }}
      />
      {value &&
        "amount" in value &&
        amount(value.amount, (n) => onChange({ ...value, amount: n }), "المبلغ")}
      {value?.type === "unit" && (
        <LocalText
          label={`الوحدة، ${label}`}
          value={value.unit}
          onChange={(unit) => onChange({ ...value, unit })}
        />
      )}
      {type === "range" && value?.type === "after" && (
        <div className="grid grid-cols-2 gap-2">
          {amount(value.min ?? 0, (min) => onChange({ ...value, min }), "من")}
          {amount(value.max ?? 0, (max) => onChange({ ...value, max }), "إلى")}
        </div>
      )}
    </div>
  );
}
