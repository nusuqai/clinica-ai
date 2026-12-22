"use client";

import { ChevronDown, Copy, RotateCcw } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import {
  baseConfig,
  dataFor,
  fullConfig,
  variantOf,
  withConfig,
  withVariant,
  type SiteComponent,
} from "@/components/website/define";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isFieldVisible, type Field, type FieldGroup } from "@/lib/website/fields";
import type { SiteData, SiteSection } from "@/lib/website/types";
import { copyJson } from "./copy-json";
import { EditorScopeProvider, useEditorScope } from "./editor-scope";
import { FieldControl } from "./field-control";
import { OwnDataControl } from "./own-data-control";
import { VariantPicker } from "./variant-picker";

const TABS: { id: FieldGroup; label: string }[] = [
  { id: "content", label: "المحتوى" },
  { id: "layout", label: "التخطيط" },
  { id: "style", label: "الألوان والحواف" },
];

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
}: {
  component: SiteComponent;
  section: SiteSection;
  data: SiteData;
  onChange: (section: SiteSection) => void;
  /** Options the page itself decides. */
  locked?: string[];
  /** What can be done with the section itself, above its options. */
  actions?: ReactNode;
}) {
  const variant = variantOf(component, section);
  const { design } = variant;
  const base = baseConfig(variant);
  const config = fullConfig(component, section);
  const changes = Object.keys(section.config ?? {}).filter((k) => !KEPT_ON_RESET.includes(k));
  const { pages } = useEditorScope();
  // Lists to pick from follow the section's own content when it has some.
  const scope = useMemo(() => ({ data: dataFor(section, data), pages }), [section, data, pages]);

  const renderField = (field: Field) => (
    <FieldControl
      key={field.key}
      field={field}
      value={config[field.key]}
      values={config}
      onChange={(value) =>
        onChange(withConfig(component, section, { ...config, [field.key]: value }))
      }
      onReset={
        field.key in (section.config ?? {})
          ? () =>
              onChange(withConfig(component, section, { ...config, [field.key]: base[field.key] }))
          : undefined
      }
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
          <VariantPicker
            component={component}
            value={variant.id}
            onChange={(id) => onChange(withVariant(component, section, id))}
          />
          {actions}
        </div>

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
                f.group === g.id && !f.shape && !locked.includes(f.key) && isFieldVisible(f, config)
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
                      section={section}
                      data={data}
                      onChange={(own) => onChange({ ...section, own })}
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

        <div className="flex gap-2 border-t border-border p-3">
          <Button
            variant="outline"
            className="flex-1"
            disabled={!changes.length && !section.own}
            onClick={() =>
              onChange({
                ...section,
                own: undefined,
                config: Object.fromEntries(
                  Object.entries(section.config ?? {}).filter(([k]) => KEPT_ON_RESET.includes(k))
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
