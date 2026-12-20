"use client";

import { ChevronDown, Copy, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { applyVariant, currentVariant, type SiteComponent } from "@/components/website/define";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  isFieldVisible,
  type ConfigValues,
  type Field,
  type FieldGroup,
} from "@/lib/website/fields";
import { cn } from "@/lib/utils";
import { copyJson } from "./copy-json";
import { FieldControl } from "./field-control";

const GROUPS: { id: FieldGroup; label: string }[] = [
  { id: "content", label: "المحتوى" },
  { id: "layout", label: "التخطيط" },
  { id: "style", label: "الشكل" },
];

/** A component's options, drawn from its field list. */
export function ConfigPanel({
  component,
  config,
  onChange,
  actions,
}: {
  component: SiteComponent;
  /** Complete: the defaults with the changes over them. */
  config: ConfigValues;
  onChange: (config: ConfigValues) => void;
  /** What can be done with the section itself, above its options. */
  actions?: ReactNode;
}) {
  const variant = currentVariant(component, config);
  const isChanged = (key: string) =>
    JSON.stringify(config[key]) !== JSON.stringify(component.defaults[key]);
  const changedCount = component.fields.filter((f) => isChanged(f.key)).length;

  const renderField = (field: Field) => (
    <FieldControl
      key={field.key}
      field={field}
      value={config[field.key]}
      onChange={(value) => onChange({ ...config, [field.key]: value })}
      onReset={
        isChanged(field.key)
          ? () => onChange({ ...config, [field.key]: component.defaults[field.key] })
          : undefined
      }
    />
  );

  return (
    <aside
      aria-label="إعدادات المكون"
      className="flex flex-col border-t border-border bg-card lg:min-h-0 lg:border-s lg:border-t-0"
    >
      <div className="border-b border-border p-4">
        <h2 className="font-heading text-base font-bold text-foreground">{component.name}</h2>
        <p className="mt-1 font-sans text-[13px] leading-relaxed text-muted-foreground">
          {component.description}
        </p>
        {actions}
        {component.variants && (
          <div
            role="group"
            aria-label="أشكال جاهزة"
            className="-mx-1 mt-3 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto p-1"
          >
            {component.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={v === variant}
                onClick={() => onChange(applyVariant(component, config, v))}
                className={cn(
                  "min-h-9 rounded-lg border px-3 font-sans text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                  v === variant
                    ? "border-primary bg-primary font-medium text-primary-foreground"
                    : "border-border text-foreground hover:bg-muted"
                )}
              >
                {v.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <Tabs defaultValue="content" dir="rtl" className="flex flex-col lg:min-h-0 lg:flex-1">
        <TabsList className="m-4 mb-0 grid w-auto grid-cols-3">
          {GROUPS.map((g) => (
            <TabsTrigger key={g.id} value={g.id} className="px-2">
              {g.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {GROUPS.map((g) => {
          const fields = component.fields.filter(
            (f) => f.group === g.id && isFieldVisible(f, config)
          );
          const advanced = fields.filter((f) => f.advanced);
          return (
            <TabsContent
              key={g.id}
              value={g.id}
              className="p-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
            >
              <div className="space-y-5">{fields.filter((f) => !f.advanced).map(renderField)}</div>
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
          disabled={!changedCount}
          onClick={() => onChange(component.defaults)}
        >
          <RotateCcw />
          إرجاع الكل
        </Button>
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => copyJson({ component: component.id, config }, "تم نسخ الإعدادات")}
        >
          <Copy />
          نسخ JSON
        </Button>
      </div>
    </aside>
  );
}
