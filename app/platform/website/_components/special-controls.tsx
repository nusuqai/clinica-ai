"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState, type MouseEvent } from "react";
import {
  BLOCK_TYPES,
  OUTER_KEYS,
  blockType,
  canEmbed,
  newBlock,
} from "@/components/website/blocks";
import { Diagram } from "@/components/website/diagrams";
import { CATEGORIES, SITE_COMPONENTS, getSiteComponent } from "@/components/website/registry";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  isFieldVisible,
  type Block,
  type ConfigValues,
  type DiagramKind,
  type DiagramPoint,
  type Field,
  type FieldValue,
  type QuizQuestion,
} from "@/lib/website/fields";
import { t, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { FieldControl } from "./field-control";
import { FoldingList, LocalText, RecordsControl } from "./list-controls";
import { useStudio } from "./studio-provider";

// ─── Quiz ──────────────────────────────────────────────────────────────────────

export function QuizControl({
  value,
  max,
  onChange,
}: {
  value: QuizQuestion[];
  max: number;
  onChange: (value: QuizQuestion[]) => void;
}) {
  const { locale } = useStudio();
  return (
    <FoldingList
      value={value}
      max={max}
      noun="سؤال"
      empty="لا توجد أسئلة. أضف أول سؤال."
      titleOf={(q) => t(q.text, locale)}
      create={(): QuizQuestion => ({
        text: { ar: "سؤال جديد؟", en: "New question?" },
        options: [
          { label: { ar: "نعم", en: "Yes" }, serviceIds: [] },
          { label: { ar: "لا", en: "No" }, serviceIds: [] },
        ],
      })}
      onChange={onChange}
    >
      {(q, i, update) => (
        <>
          <LocalText
            label={`نص السؤال ${i + 1}`}
            value={q.text}
            onChange={(text) => update({ ...q, text })}
          />
          <FoldingList
            value={q.options}
            max={6}
            noun="إجابة"
            empty="السؤال بلا إجابات لن يظهر."
            titleOf={(o) => t(o.label, locale)}
            create={() => ({ label: { ar: "إجابة جديدة", en: "New answer" }, serviceIds: [] })}
            onChange={(options) => update({ ...q, options })}
          >
            {(o, n, updateOption) => (
              <>
                <LocalText
                  label={`نص الإجابة ${n + 1}`}
                  value={o.label}
                  onChange={(label) => updateOption({ ...o, label })}
                />
                <RecordsControl
                  from="services"
                  label="الخدمات التي تشير إليها الإجابة"
                  emptyText="لا تشير إلى خدمة"
                  value={o.serviceIds}
                  onChange={(serviceIds) => updateOption({ ...o, serviceIds })}
                />
              </>
            )}
          </FoldingList>
        </>
      )}
    </FoldingList>
  );
}

// ─── Points on a drawing ───────────────────────────────────────────────────────

/** Pick an area, then click the drawing to place it (or the teeth it covers). */
export function PointsControl({
  diagram,
  value,
  onChange,
}: {
  diagram: DiagramKind;
  value: DiagramPoint[];
  onChange: (value: DiagramPoint[]) => void;
}) {
  const { locale } = useStudio();
  const [picked, setPicked] = useState(0);
  const at = Math.min(picked, value.length - 1);
  const point = value[at];
  const teeth = diagram === "teeth";
  const update = (next: Partial<DiagramPoint>) =>
    onChange(value.map((p, i) => (i === at ? { ...p, ...next } : p)));

  const place = (e: MouseEvent<HTMLDivElement>) => {
    if (teeth || !point) return;
    const box = e.currentTarget.getBoundingClientRect();
    update({
      x: Math.round(((e.clientX - box.left) / box.width) * 100),
      y: Math.round(((e.clientY - box.top) / box.height) * 100),
    });
  };
  /** A tooth belongs to one area: giving it to this one takes it from the others. */
  const toggleTooth = (tooth: number) => {
    if (!point) return;
    const had = point.teeth.includes(tooth);
    onChange(
      value.map((p, i) => ({
        ...p,
        teeth:
          i === at && !had ? [...p.teeth, tooth] : p.teeth.filter((existing) => existing !== tooth),
      }))
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {value.map((p, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === at}
            onClick={() => setPicked(i)}
            className={cn(
              "min-h-9 rounded-lg border px-3 font-sans text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
              i === at
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-foreground hover:bg-muted"
            )}
          >
            {t(p.label, locale) || `منطقة ${i + 1}`}
          </button>
        ))}
        <Button
          variant="outline"
          size="sm"
          disabled={value.length >= 12}
          onClick={() => {
            onChange([
              ...value,
              {
                label: { ar: "منطقة جديدة", en: "New area" },
                x: 50,
                y: 50,
                teeth: [],
                serviceIds: [],
              },
            ]);
            setPicked(value.length);
          }}
        >
          <Plus />
          إضافة
        </Button>
      </div>

      <div className="rounded-xl border border-border bg-background p-4">
        <div
          className={cn(
            "relative mx-auto max-w-[240px] text-foreground",
            !teeth && "cursor-crosshair"
          )}
          onClick={place}
        >
          <Diagram kind={diagram} points={value} active={at} onTooth={toggleTooth} />
          {!teeth &&
            value.map((p, i) => (
              <span
                key={i}
                aria-hidden
                className={cn(
                  "pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary",
                  i === at ? "size-5 bg-primary" : "size-4 bg-card"
                )}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
              />
            ))}
        </div>
      </div>

      {point && (
        <div className="space-y-2">
          <div className="flex items-center gap-1">
            <LocalText
              label="اسم المنطقة"
              value={point.label}
              onChange={(label) => update({ label })}
            />
            <Button
              variant="ghost-destructive"
              size="icon-sm"
              aria-label={`حذف ${point.label.ar}`}
              onClick={() => onChange(value.filter((_, i) => i !== at))}
            >
              <Trash2 />
            </Button>
          </div>
          <RecordsControl
            from="services"
            label="خدمات المنطقة"
            emptyText="بلا خدمات لن تظهر المنطقة"
            value={point.serviceIds}
            onChange={(serviceIds) => update({ serviceIds })}
          />
        </div>
      )}
    </div>
  );
}

// ─── Pieces of a custom section ────────────────────────────────────────────────

const PLACES: { value: Block["place"]; label: string }[] = [
  { value: "full", label: "كامل" },
  { value: "start", label: "أول" },
  { value: "middle", label: "أوسط" },
  { value: "end", label: "أخير" },
];
const EMBEDDABLE = SITE_COMPONENTS.filter(canEmbed);

export function BlocksControl({
  value,
  onChange,
}: {
  value: Block[];
  onChange: (value: Block[]) => void;
}) {
  const { locale } = useStudio();
  const [type, setType] = useState("heading");

  const titleOf = (b: Block) => {
    const name = blockType(b.type)?.label ?? b.type;
    if (b.type === "component") return getSiteComponent(b.config.component as string)?.name ?? name;
    const text = (b.config.text ?? b.config.title) as L10n | undefined;
    return text && t(text, locale) ? `${name}: ${t(text, locale)}` : name;
  };

  return (
    <div className="space-y-2">
      <Select dir="rtl" value={type} onValueChange={setType}>
        <SelectTrigger aria-label="نوع العنصر الجديد">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {BLOCK_TYPES.map((b) => (
            <SelectItem key={b.type} value={b.type}>
              {b.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FoldingList
        value={value}
        max={30}
        noun="عنصر"
        empty="القسم فارغ. اختر نوعًا ثم أضفه."
        titleOf={titleOf}
        create={() => newBlock(type)}
        onChange={onChange}
      >
        {(block, i, update) => <BlockEditor key={i} block={block} onChange={update} />}
      </FoldingList>
    </div>
  );
}

function BlockEditor({ block, onChange }: { block: Block; onChange: (block: Block) => void }) {
  const embedded = block.type === "component";
  const component = embedded ? getSiteComponent(block.config.component as string) : undefined;
  const fields: Field[] = embedded
    ? (component?.fields.filter((f) => !OUTER_KEYS.includes(f.key)) ?? [])
    : (blockType(block.type)?.fields ?? []);
  const inner = (embedded ? block.config.config : block.config) as ConfigValues;
  const values = {
    ...(embedded ? component?.defaults : blockType(block.type)?.defaults),
    ...inner,
  } as ConfigValues;
  const set = (key: string, next: FieldValue) => {
    const config = { ...inner, [key]: next };
    onChange({ ...block, config: embedded ? { ...block.config, config } : config });
  };

  return (
    <div className="space-y-4 pt-1">
      <div className="space-y-1">
        <p className="font-sans text-xs text-muted-foreground">العمود</p>
        <ToggleGroup
          type="single"
          aria-label="العمود"
          value={block.place}
          onValueChange={(place) => place && onChange({ ...block, place: place as Block["place"] })}
          className="grid grid-cols-4 gap-0.5 rounded-lg bg-muted p-0.5"
        >
          {PLACES.map((p) => (
            <ToggleGroupItem
              key={p.value}
              value={p.value}
              className="h-9 px-1 data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm"
            >
              {p.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      {embedded && (
        <div className="space-y-1">
          <p className="font-sans text-xs text-muted-foreground">المكوّن</p>
          <Select
            dir="rtl"
            value={component?.id}
            onValueChange={(id) => onChange({ ...block, config: { component: id, config: {} } })}
          >
            <SelectTrigger aria-label="المكوّن">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.filter((g) => EMBEDDABLE.some((c) => c.category === g.id)).map((g) => (
                <SelectGroup key={g.id}>
                  <SelectLabel>{g.label}</SelectLabel>
                  {EMBEDDABLE.filter((c) => c.category === g.id).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {fields
        .filter((f) => isFieldVisible(f, values))
        .map((f) => (
          <FieldControl
            key={f.key}
            field={f}
            value={values[f.key]}
            onChange={(next) => set(f.key, next)}
          />
        ))}
    </div>
  );
}
