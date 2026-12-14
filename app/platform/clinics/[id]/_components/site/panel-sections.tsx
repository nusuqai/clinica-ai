"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Eye, EyeOff, Lock, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/utils";
import {
  REVEALS,
  SECTION_TYPES,
  TONES,
  type SectionType,
  type SiteDocument,
  type SiteSection,
  type Tone,
} from "@/lib/site/schema";
import {
  SECTIONS,
  sectionAllowed,
  sectionProps,
  sectionVariant,
  type SiteClinicKind,
} from "@/lib/site/sections";
import { derivePalette, tonePalette } from "@/lib/site/theme";
import { ChoiceSelect, Field, FieldList, LTextInput, moved, type FieldContext } from "./fields";

// The page as a list: one row per section, in page order. Each row carries the
// colour of its band, so the list reads as a miniature of the page.

const TONE_LABEL: Record<Tone, string> = {
  canvas: "لون الصفحة",
  surface: "فاتح",
  tint: "مُلوَّن",
  inverse: "اللون الأساسي",
};

const REVEAL_LABEL: Record<(typeof REVEALS)[number], string> = {
  inherit: "حسب تصميم القسم",
  none: "بدون حركة",
  fade: "ظهور تدريجي",
  rise: "صعود",
  unveil: "انكشاف",
  cascade: "تتابع",
};

function useToneColors(doc: SiteDocument): Record<Tone, string> {
  const base = derivePalette(doc.theme);
  const dark = doc.theme.mode === "dark";
  return Object.fromEntries(
    TONES.map((tone) => [tone, tonePalette(base, tone, dark).background])
  ) as Record<Tone, string>;
}

function newSectionId(type: SectionType, sections: SiteSection[]): string {
  const taken = new Set(sections.map((s) => s.id));
  const base = type === "booking" ? "book" : type;
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
  return id;
}

export function SectionsPanel({
  doc,
  kind,
  ctx,
  onChange,
}: {
  doc: SiteDocument;
  kind: SiteClinicKind;
  ctx: FieldContext;
  onChange: (sections: SiteSection[]) => void;
}) {
  const confirm = useConfirm();
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const tones = useToneColors(doc);
  const sections = doc.sections;

  const patch = (id: string, change: Partial<SiteSection>) =>
    onChange(sections.map((s) => (s.id === id ? { ...s, ...change } : s)));

  function add(type: SectionType) {
    const def = SECTIONS[type];
    const section: SiteSection = {
      id: newSectionId(type, sections),
      type,
      variant: def.variants[0].key,
      hidden: false,
      tone: "canvas",
      reveal: "inherit",
      navLabel: def.nav ?? {},
      props: {},
    };
    // New sections go in above the booking block, which closes the page.
    const at = sections.findIndex((s) => s.type === "booking");
    onChange(
      at === -1
        ? [...sections, section]
        : [...sections.slice(0, at), section, ...sections.slice(at)]
    );
    setOpenId(section.id);
    setAdding(false);
  }

  async function remove(section: SiteSection) {
    const ok = await confirm({
      title: "حذف القسم",
      description: <>حذف قسم «{SECTIONS[section.type].label}» من الصفحة؟</>,
      warning: "يُحذف محتوى القسم المكتوب معه. لإخفائه مؤقتاً استخدم زر الإخفاء.",
    });
    if (ok) onChange(sections.filter((s) => s.id !== section.id));
  }

  const addable = SECTION_TYPES.filter((type) => sectionAllowed(type, kind)).map((type) => ({
    type,
    def: SECTIONS[type],
    taken: !!SECTIONS[type].single && sections.some((s) => s.type === type),
  }));

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-1.5">
        {sections.map((section, i) => {
          const def = SECTIONS[section.type];
          const allowed = sectionAllowed(section.type, kind);
          const open = openId === section.id;
          const variant = sectionVariant(section);
          return (
            <li
              key={section.id}
              className={cn(
                "rounded-xl border bg-card transition-colors",
                open ? "border-foreground/25" : "border-border"
              )}
            >
              <div className="flex items-center gap-1 p-1.5">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : section.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                >
                  {/* The band's colour on the site. */}
                  <span
                    aria-hidden="true"
                    className="h-9 w-3.5 shrink-0 rounded-[5px] border border-black/15"
                    style={{ background: tones[section.tone] }}
                  />
                  <span
                    className={cn("min-w-0 flex-1", (section.hidden || !allowed) && "opacity-50")}
                  >
                    <span className="block truncate font-sans text-[13px] font-semibold text-foreground">
                      {def.label}
                    </span>
                    <span className="block truncate font-sans text-[11px] text-muted-foreground">
                      {allowed
                        ? (def.variants.find((v) => v.key === variant)?.label ?? variant)
                        : "غير متاح لنوع هذه العيادة"}
                    </span>
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                      open && "rotate-180"
                    )}
                  />
                </button>
                {def.required ? (
                  <Hint label="قسم أساسي لا يُحذف ولا يُخفى">
                    <span className="flex h-7 w-7 items-center justify-center text-muted-foreground">
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                  </Hint>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={section.hidden ? "إظهار القسم" : "إخفاء القسم"}
                    onClick={() => patch(section.id, { hidden: !section.hidden })}
                  >
                    {section.hidden ? <EyeOff /> : <Eye />}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="تحريك لأعلى"
                  disabled={i === 0}
                  onClick={() => onChange(moved(sections, i, i - 1))}
                >
                  <ArrowUp />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="تحريك لأسفل"
                  disabled={i === sections.length - 1}
                  onClick={() => onChange(moved(sections, i, i + 1))}
                >
                  <ArrowDown />
                </Button>
              </div>

              {open && (
                <div className="flex flex-col gap-4 border-t border-border p-3">
                  <p className="font-sans text-xs text-muted-foreground">{def.description}</p>
                  {def.variants.length > 1 && (
                    <Field label="الشكل">
                      <div className="grid grid-cols-2 gap-1.5">
                        {def.variants.map((v) => (
                          <button
                            key={v.key}
                            type="button"
                            aria-pressed={variant === v.key}
                            onClick={() => patch(section.id, { variant: v.key })}
                            className={cn(
                              "rounded-lg border p-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                              variant === v.key
                                ? "border-primary bg-primary/5"
                                : "border-border hover:bg-muted"
                            )}
                          >
                            <span className="block font-sans text-[13px] font-semibold text-foreground">
                              {v.label}
                            </span>
                            <span className="mt-0.5 block font-sans text-[11px] leading-snug text-muted-foreground">
                              {v.note}
                            </span>
                          </button>
                        ))}
                      </div>
                    </Field>
                  )}
                  <Field label="خلفية القسم">
                    <div className="grid grid-cols-4 gap-1.5">
                      {TONES.map((tone) => (
                        <button
                          key={tone}
                          type="button"
                          aria-pressed={section.tone === tone}
                          onClick={() => patch(section.id, { tone })}
                          className={cn(
                            "flex flex-col items-center gap-1.5 rounded-lg border p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                            section.tone === tone
                              ? "border-primary"
                              : "border-border hover:bg-muted"
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className="h-6 w-full rounded-md border border-black/10"
                            style={{ background: tones[tone] }}
                          />
                          <span className="font-sans text-[10px] text-muted-foreground">
                            {TONE_LABEL[tone]}
                          </span>
                        </button>
                      ))}
                    </div>
                  </Field>
                  <Field label="حركة الظهور">
                    <ChoiceSelect
                      value={section.reveal}
                      onChange={(reveal) =>
                        patch(section.id, { reveal: reveal as SiteSection["reveal"] })
                      }
                      options={REVEALS.map((r) => ({ value: r, label: REVEAL_LABEL[r] }))}
                    />
                  </Field>
                  <Field label="اسمه في قائمة الموقع" hint="فارغ = لا يظهر في القائمة">
                    <LTextInput
                      value={section.navLabel}
                      onChange={(navLabel) => patch(section.id, { navLabel })}
                      locales={ctx.locales}
                    />
                  </Field>
                  <FieldList
                    ctx={ctx}
                    fields={def.fields}
                    // Parsed, so every field has its default and `showWhen` can compare.
                    values={sectionProps(section.type, section.props) as Record<string, unknown>}
                    onChange={(props) => patch(section.id, { props })}
                  />
                  {!def.required && (
                    <Button
                      type="button"
                      variant="ghost-destructive"
                      size="sm"
                      className="self-start"
                      onClick={() => remove(section)}
                    >
                      <Trash2 />
                      حذف القسم
                    </Button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <Popover open={adding} onOpenChange={setAdding}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="self-start">
            <Plus />
            إضافة قسم
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="max-h-80 w-72 overflow-y-auto p-1">
          {addable.map(({ type, def, taken }) => (
            <button
              key={type}
              type="button"
              disabled={taken}
              onClick={() => add(type)}
              className="block w-full rounded-lg px-2.5 py-2 text-start hover:bg-muted focus-visible:bg-muted focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span className="block font-sans text-[13px] font-semibold text-foreground">
                {def.label}
                {taken && (
                  <span className="ms-2 font-normal text-muted-foreground">موجود في الصفحة</span>
                )}
              </span>
              <span className="block font-sans text-[11px] text-muted-foreground">
                {def.description}
              </span>
            </button>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}
