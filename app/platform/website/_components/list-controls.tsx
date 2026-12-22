"use client";

import { ChevronDown, Eye, EyeOff, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { BUTTON_LOOKS } from "@/components/website/parts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ActionItem, ItemField, MediaItem, RecordList } from "@/lib/website/fields";
import { t, type L10n, type SiteData } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { useEditorScope } from "./editor-scope";
import { LinkControl } from "./link-control";
import { MediaControl, Thumb } from "./media-control";
import { RowActions } from "./row-actions";
import { DragHandle, SortableItem, SortableList, moved } from "./sortable";
import { useStudio } from "./studio-provider";

/** Text in the language the preview is showing. */
export function LocalText({
  value,
  label,
  multiline = false,
  onChange,
}: {
  value: L10n | undefined;
  label: string;
  multiline?: boolean;
  onChange: (value: L10n) => void;
}) {
  const { locale } = useStudio();
  const text = value ?? { ar: "", en: "" };
  const Control = multiline ? Textarea : Input;
  return (
    <Control
      aria-label={label}
      placeholder={label.replace(/ \d+$/, "")}
      dir={locale === "ar" ? "rtl" : "ltr"}
      value={text[locale]}
      onChange={(e) => onChange({ ...text, [locale]: e.target.value })}
    />
  );
}

/**
 * A list whose rows fold away: one row is open at a time, so ten questions or
 * ten photos stay a short list.
 */
export function FoldingList<T>({
  value,
  max,
  noun,
  empty,
  titleOf,
  leadOf,
  create,
  adder,
  onChange,
  children,
}: {
  value: T[];
  max: number;
  noun: string;
  empty: string;
  titleOf: (item: T, i: number) => string;
  leadOf?: (item: T) => ReactNode;
  /** One new row for the add button… */
  create?: () => T;
  /** …or another way to add. It gets a function that opens a row. */
  adder?: (open: (index: number) => void) => ReactNode;
  onChange: (value: T[]) => void;
  children: (item: T, i: number, update: (next: T) => void) => ReactNode;
}) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div>
      <ul className="divide-y divide-border rounded-xl border border-border">
        <SortableList
          count={value.length}
          nameOf={(i) => titleOf(value[i], i) || `${noun} ${i + 1}`}
          onMove={(from, to) => {
            // The open row stays open where it lands.
            setOpen(open === from ? to : null);
            onChange(moved(value, from, to));
          }}
        >
          {value.map((item, i) => {
            const title = titleOf(item, i) || `${noun} ${i + 1}`;
            const on = open === i;
            return (
              <SortableItem key={i} index={i}>
                {(drag) => (
                  <li
                    ref={drag.ref}
                    style={drag.style}
                    className={cn("p-1.5", drag.dragging && "rounded-lg bg-card shadow-md")}
                  >
                    <div className="flex items-center">
                      <DragHandle handle={drag.handle} label={title} />
                      <button
                        type="button"
                        aria-expanded={on}
                        aria-label={`تعديل ${noun} ${i + 1}: ${title}`}
                        onClick={() => setOpen(on ? null : i)}
                        className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 text-start font-sans text-sm text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                      >
                        <ChevronDown
                          className={cn(
                            "size-4 shrink-0 text-muted-foreground transition-transform",
                            on && "rotate-180"
                          )}
                        />
                        {leadOf?.(item)}
                        <span className="truncate">{title}</span>
                      </button>
                      <RowActions
                        list={value}
                        index={i}
                        name={`${noun} ${i + 1}`}
                        onChange={(next) => {
                          setOpen(null);
                          onChange(next);
                        }}
                      />
                    </div>
                    {on && (
                      <div className="space-y-2 px-1.5 pb-2 pt-1">
                        {children(item, i, (next) =>
                          onChange(value.map((x, n) => (n === i ? next : x)))
                        )}
                      </div>
                    )}
                  </li>
                )}
              </SortableItem>
            );
          })}
        </SortableList>
        {!value.length && (
          <li className="p-4 text-center font-sans text-sm text-muted-foreground">{empty}</li>
        )}
      </ul>
      {adder?.(setOpen)}
      {create && (
        <Button
          variant="outline"
          size="sm"
          className="mt-2 w-full"
          disabled={value.length >= max}
          onClick={() => {
            onChange([...value, create()]);
            setOpen(value.length);
          }}
        >
          <Plus />
          {value.length >= max ? `الحد الأقصى ${max}` : `إضافة ${noun}`}
        </Button>
      )}
    </div>
  );
}

export function ItemsControl({
  value,
  max,
  itemFields,
  onChange,
}: {
  value: MediaItem[];
  max: number;
  itemFields: ItemField[];
  onChange: (value: MediaItem[]) => void;
}) {
  const { locale } = useStudio();
  const firstText = itemFields.find((f) => !f.type || f.type === "text");
  const picture = itemFields.find((f) => f.type === "image");
  return (
    <FoldingList
      value={value}
      max={max}
      noun="عنصر"
      empty="القائمة فارغة. أضف أول عنصر."
      titleOf={(item) =>
        firstText ? t((item[firstText.key] as L10n) ?? { ar: "", en: "" }, locale) : ""
      }
      leadOf={
        picture
          ? (item) => (
              <Thumb
                kind="image"
                url={item[picture.key] as string | null}
                className="size-8 shrink-0 rounded-md"
              />
            )
          : undefined
      }
      create={() =>
        Object.fromEntries(
          itemFields.map((f) => [
            f.key,
            !f.type || f.type === "text"
              ? { ar: f === firstText ? "عنصر جديد" : "", en: f === firstText ? "New item" : "" }
              : null,
          ])
        )
      }
      onChange={onChange}
    >
      {(item, i, update) =>
        itemFields.map((f) => {
          const set = (next: L10n | string | null) => update({ ...item, [f.key]: next });
          const label = `${f.label} ${i + 1}`;
          if (f.type === "image" || f.type === "video")
            return (
              <Labelled key={f.key} label={f.label}>
                <MediaControl
                  kind={f.type}
                  label={label}
                  value={item[f.key] as string | null}
                  onChange={set}
                />
              </Labelled>
            );
          if (f.type === "link")
            return (
              <Labelled key={f.key} label={f.label}>
                <LinkControl
                  label={label}
                  value={(item[f.key] as string | null) ?? "https://"}
                  onChange={set}
                />
              </Labelled>
            );
          return (
            <LocalText
              key={f.key}
              label={label}
              multiline={f.multiline}
              value={item[f.key] as L10n}
              onChange={set}
            />
          );
        })
      }
    </FoldingList>
  );
}

export function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="font-sans text-xs text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

export function ActionsControl({
  value,
  max,
  onChange,
}: {
  value: ActionItem[];
  max: number;
  onChange: (value: ActionItem[]) => void;
}) {
  const { locale } = useStudio();
  return (
    <FoldingList
      value={value}
      max={max}
      noun="زر"
      empty="لا توجد أزرار."
      titleOf={(a) => t(a.label, locale)}
      create={(): ActionItem => ({
        label: { ar: "زر جديد", en: "New button" },
        href: "#book",
        look: "outline",
      })}
      onChange={onChange}
    >
      {(a, i, update) => (
        <>
          <LocalText
            label={`نص الزر ${i + 1}`}
            value={a.label}
            onChange={(label) => update({ ...a, label })}
          />
          <Select
            dir="rtl"
            value={a.look}
            onValueChange={(look) => update({ ...a, look: look as ActionItem["look"] })}
          >
            <SelectTrigger aria-label={`شكل الزر ${i + 1}`} className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BUTTON_LOOKS.map((l) => (
                <SelectItem key={l.value} value={l.value}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <LinkControl
            label={`وجهة الزر ${i + 1}`}
            value={a.href}
            onChange={(href) => update({ ...a, href })}
          />
        </>
      )}
    </FoldingList>
  );
}

/** The pieces inside a section: their order, and which are hidden. */
export function PartsControl({
  value,
  options,
  onChange,
}: {
  value: string[];
  options: { value: string; label: string }[];
  onChange: (value: string[]) => void;
}) {
  const label = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  const hidden = options.filter((o) => !value.includes(o.value));
  return (
    <ul className="divide-y divide-border rounded-xl border border-border">
      <SortableList
        count={value.length}
        nameOf={(i) => label(value[i])}
        onMove={(from, to) => onChange(moved(value, from, to))}
      >
        {value.map((v, i) => (
          <SortableItem key={v} index={i}>
            {(drag) => (
              <li
                ref={drag.ref}
                style={drag.style}
                className={cn(
                  "flex items-center p-1",
                  drag.dragging && "rounded-lg bg-card shadow-md"
                )}
              >
                <DragHandle handle={drag.handle} label={label(v)} />
                <span className="flex-1 ps-1 font-sans text-sm text-foreground">{label(v)}</span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`إخفاء ${label(v)}`}
                  onClick={() => onChange(value.filter((x) => x !== v))}
                >
                  <Eye />
                </Button>
              </li>
            )}
          </SortableItem>
        ))}
      </SortableList>
      {/* Hidden parts have no place yet; their names line up with the ones above. */}
      {hidden.map((o) => (
        <li key={o.value} className="flex items-center bg-muted/50 p-1 ps-8">
          <span className="flex-1 font-sans text-sm text-muted-foreground">{o.label}</span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`إظهار ${o.label}`}
            onClick={() => onChange([...value, o.value])}
          >
            <EyeOff />
          </Button>
        </li>
      ))}
    </ul>
  );
}

// ─── Records from the clinic's data ────────────────────────────────────────────

function recordsOf(data: SiteData, from: RecordList): { id: string; name: string }[] {
  return (data[from] as { id: string }[]).map((record) => {
    const r = record as Record<string, unknown>;
    const text = (r.name ?? r.title ?? r.label ?? r.question ?? r.author) as L10n;
    return { id: record.id, name: text.ar };
  });
}

export function RecordsControl({
  from,
  label,
  value,
  emptyText = "الكل ظاهر. اختر بعضها لتعرضه وحده.",
  onChange,
}: {
  from: RecordList;
  label: string;
  value: string[];
  emptyText?: string;
  onChange: (value: string[]) => void;
}) {
  const { data } = useEditorScope();
  const records = recordsOf(data, from);
  return (
    <div className="rounded-xl border border-border">
      <div className="flex min-h-9 items-center justify-between gap-2 border-b border-border px-3 font-sans text-xs text-muted-foreground">
        {value.length ? `${value.length} من ${records.length}` : emptyText}
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="min-h-8 font-medium text-foreground hover:underline"
          >
            إلغاء الاختيار
          </button>
        )}
      </div>
      <ul role="group" aria-label={label} className="max-h-52 overflow-y-auto p-1.5">
        {records.map((r) => (
          <li key={r.id}>
            <label className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-1.5 font-sans text-sm text-foreground hover:bg-muted">
              <Checkbox
                checked={value.includes(r.id)}
                onCheckedChange={(on) =>
                  onChange(on ? [...value, r.id] : value.filter((x) => x !== r.id))
                }
              />
              {r.name}
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RecordControl({
  id,
  from,
  value,
  onChange,
}: {
  id: string;
  from: RecordList;
  value: string | null;
  onChange: (value: string) => void;
}) {
  const { data } = useEditorScope();
  return (
    <Select dir="rtl" value={value ?? undefined} onValueChange={onChange}>
      <SelectTrigger id={id}>
        <SelectValue placeholder="اختر" />
      </SelectTrigger>
      <SelectContent>
        {recordsOf(data, from).map((r) => (
          <SelectItem key={r.id} value={r.id}>
            {r.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
