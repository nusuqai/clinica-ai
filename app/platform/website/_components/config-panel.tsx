"use client";

import { ChevronDown, Copy, Moon, RotateCcw } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import {
  baseConfig,
  dataFor,
  fullConfig,
  onScreen,
  variantOf,
  withConfig,
  withScreenEdit,
  withVariant,
  type SiteComponent,
} from "@/components/website/define";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  isFieldVisible,
  type ConfigValues,
  type Field,
  type FieldGroup,
} from "@/lib/website/fields";
import { isDarkField } from "@/lib/website/dark";
import INERT from "@/lib/website/inert.json";
import type { SiteData, SiteSection } from "@/lib/website/types";
import { copyJson } from "./copy-json";
import { EditorScopeProvider, useEditorScope } from "./editor-scope";
import { FieldControl } from "./field-control";
import { OwnDataControl } from "./own-data-control";
import { ScreenControl } from "./screen-control";
import { useStudio } from "./studio-provider";
import { VariantPicker } from "./variant-picker";

const TABS: { id: FieldGroup; label: string }[] = [
  { id: "content", label: "المحتوى" },
  { id: "layout", label: "التخطيط" },
  { id: "style", label: "الألوان والحواف" },
];

/**
 * Options a variant does not use (measured by scripts/website-manifest.mjs):
 * the panel leaves them out, so every option shown changes what is on screen.
 */
const unused = (component: string, variant: string): readonly string[] =>
  (INERT as Record<string, string[]>)[`${component}/${variant}`] ?? [];

/** They belong to the website or the page, so "back to the original" leaves them. */
const KEPT_ON_RESET = ["links", "screen"];

/** A section's shape, content and options, drawn from its design's field list. */
export function ConfigPanel({
  component,
  section,
  data,
  onChange,
  locked = [],
  actions,
  perScreen = false,
}: {
  component: SiteComponent;
  section: SiteSection;
  data: SiteData;
  onChange: (section: SiteSection) => void;
  /** Options the page itself decides. */
  locked?: string[];
  /** What can be done with the section itself, above its options. */
  actions?: ReactNode;
  /** Each screen size can hide the section or have its own design. */
  perScreen?: boolean;
}) {
  const { device, scheme } = useStudio();
  // In dark mode the panel shows, and changes, only what dark mode has of its own.
  const darkEdit = perScreen && scheme === "dark";
  // On a smaller screen the panel shows, and changes, what that screen draws.
  const small = perScreen && device !== "desktop" ? device : null;
  const shown = small ? onScreen(component, section, small) : section;
  const write = (edited: SiteSection) =>
    onChange(small ? withScreenEdit(component, section, small, edited) : edited);
  const variant = variantOf(component, shown);
  const { design } = variant;
  const base = baseConfig(variant);
  const config = fullConfig(component, shown);
  const idle = unused(component.id, variant.id);
  const changes = darkEdit
    ? Object.keys(section.dark ?? {})
    : small
      ? Object.keys(section.screens?.[small]?.config ?? {})
      : Object.keys(section.config ?? {}).filter((k) => !KEPT_ON_RESET.includes(k));
  const { pages } = useEditorScope();
  // Lists to pick from follow the section's own content when it has some.
  const scope = useMemo(() => ({ data: dataFor(section, data), pages }), [section, data, pages]);

  const renderField = (field: Field) => (
    <FieldControl
      key={field.key}
      field={field}
      value={config[field.key]}
      values={config}
      onChange={(value) => write(withConfig(component, shown, { ...config, [field.key]: value }))}
      onReset={
        field.key in (shown.config ?? {})
          ? () => write(withConfig(component, shown, { ...config, [field.key]: base[field.key] }))
          : undefined
      }
    />
  );

  const darkOwn = (section.dark ?? {}) as ConfigValues;
  const darkShown = { ...config, ...darkOwn };
  const setDark = (key: string, value?: ConfigValues[string]) => {
    const next = { ...darkOwn };
    if (value === undefined) delete next[key];
    else next[key] = value;
    onChange({ ...section, dark: Object.keys(next).length ? next : undefined });
  };
  const darkFields = design.fields.filter(
    (f) =>
      isDarkField(f) &&
      !locked.includes(f.key) &&
      !idle.includes(f.key) &&
      isFieldVisible(f, darkShown)
  );
  const renderDarkField = (field: Field) => (
    <FieldControl
      key={field.key}
      field={field}
      value={darkShown[field.key]}
      values={darkShown}
      onChange={(value) => setDark(field.key, value)}
      onReset={field.key in darkOwn ? () => setDark(field.key) : undefined}
    />
  );

  return (
    <EditorScopeProvider value={scope}>
      <aside
        aria-label="إعدادات المكون"
        className="flex flex-col border-t border-border bg-card lg:min-h-0 lg:border-s lg:border-t-0"
      >
        <div className="space-y-3 border-b border-border p-4">
          <div>
            <h2 className="font-heading text-base font-bold text-foreground">{component.name}</h2>
            <p className="mt-1 font-sans text-[13px] leading-relaxed text-muted-foreground">
              {design.description}
            </p>
          </div>
          {darkEdit ? (
            <p className="flex gap-2.5 rounded-lg border border-border bg-muted/40 p-3 font-sans text-[13px] leading-relaxed text-muted-foreground">
              <Moon aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                <span className="font-medium text-foreground">تعدّل الوضع الداكن.</span> الشكل
                والنصوص مشتركة مع الفاتح، وما تغيّره هنا يظهر في الوضع الداكن فقط.
              </span>
            </p>
          ) : (
            <>
              {perScreen && (
                <ScreenControl component={component} section={section} onChange={onChange} />
              )}
              <VariantPicker
                component={component}
                value={variant.id}
                onChange={(id) => write(withVariant(component, shown, id))}
              />
            </>
          )}
          {actions}
        </div>

        {darkEdit ? (
          <div className="space-y-5 p-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {darkFields.map(renderDarkField)}
            {!darkFields.length && (
              <p className="font-sans text-sm leading-relaxed text-muted-foreground">
                لا توجد خلفيات أو ألوان أو صور في هذا الشكل. يأخذ ألوانه في الوضع الداكن من لوحة
                الألوان تلقائيًا.
              </p>
            )}
          </div>
        ) : (
          <Tabs defaultValue="content" dir="rtl" className="flex flex-col lg:min-h-0 lg:flex-1">
            <TabsList className="m-4 mb-0 grid w-auto grid-cols-[1fr_1fr_1.4fr]">
              {TABS.map((g) => (
                <TabsTrigger key={g.id} value={g.id} className="px-1.5">
                  {g.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {TABS.map((g) => {
              const fields = design.fields.filter(
                (f) =>
                  f.group === g.id &&
                  !f.shape &&
                  !locked.includes(f.key) &&
                  !idle.includes(f.key) &&
                  isFieldVisible(f, config)
              );
              const simple = fields.filter((f) => !f.advanced);
              const advanced = fields.filter((f) => f.advanced);
              return (
                <TabsContent
                  key={g.id}
                  value={g.id}
                  className="relative p-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
                >
                  <div className="space-y-5">
                    {g.id === "content" && design.uses && (
                      <OwnDataControl
                        uses={design.uses}
                        section={shown}
                        data={data}
                        onChange={(own) => write({ ...shown, own })}
                      />
                    )}
                    {simple.map(renderField)}
                    {!simple.length && !(g.id === "content" && design.uses) && (
                      <p className="font-sans text-sm text-muted-foreground">
                        {advanced.length
                          ? "لا شيء هنا غير الإعدادات المتقدمة."
                          : "لا توجد خيارات هنا لهذا الشكل."}
                      </p>
                    )}
                  </div>
                  {advanced.length > 0 && (
                    <Collapsible className="mt-6 border-t border-border pt-2">
                      <CollapsibleTrigger className="group flex h-11 w-full items-center justify-between rounded-lg font-sans text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30">
                        إعدادات متقدمة
                        <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
                      </CollapsibleTrigger>
                      <CollapsibleContent className="space-y-5 pt-2">
                        {advanced.map(renderField)}
                      </CollapsibleContent>
                    </Collapsible>
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        )}

        <div className="flex gap-2 border-t border-border p-3">
          <Button
            variant="outline"
            className="flex-1"
            disabled={!changes.length && (darkEdit || !!small || !section.own)}
            onClick={() =>
              darkEdit
                ? onChange({ ...section, dark: undefined })
                : small
                  ? onChange({
                      ...section,
                      screens: section.screens?.[small]
                        ? { ...section.screens, [small]: { ...section.screens[small], config: {} } }
                        : section.screens,
                    })
                  : onChange({
                      ...section,
                      own: undefined,
                      config: Object.fromEntries(
                        Object.entries(section.config ?? {}).filter(([k]) =>
                          KEPT_ON_RESET.includes(k)
                        )
                      ),
                    })
            }
          >
            <RotateCcw />
            إرجاع الكل
          </Button>
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => copyJson({ ...section, variant: variant.id }, "تم نسخ الإعدادات")}
          >
            <Copy />
            نسخ JSON
          </Button>
        </div>
      </aside>
    </EditorScopeProvider>
  );
}
