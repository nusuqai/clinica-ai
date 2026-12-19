"use client";

import { ChevronDown, Copy, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import type { SiteComponent } from "@/components/website/define";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isFieldVisible, type Field, type FieldGroup } from "@/lib/website/fields";
import { FieldControl } from "./field-control";
import { useStudio } from "./studio-provider";

const GROUPS: { id: FieldGroup; label: string }[] = [
  { id: "content", label: "المحتوى" },
  { id: "layout", label: "التخطيط" },
  { id: "style", label: "الشكل" },
];

/** A component's options, drawn from its field list. */
export function ConfigPanel({ component }: { component: SiteComponent }) {
  const { configOf, setField, resetConfig } = useStudio();
  const config = configOf(component.id);
  const isChanged = (key: string) =>
    JSON.stringify(config[key]) !== JSON.stringify(component.defaults[key]);
  const changedCount = component.fields.filter((f) => isChanged(f.key)).length;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify({ component: component.id, config }, null, 2)
      );
      toast.success("تم نسخ الإعدادات");
    } catch {
      toast.error("تعذّر النسخ. اسمح للمتصفح بالوصول إلى الحافظة ثم أعد المحاولة.");
    }
  };

  const renderField = (field: Field) => (
    <FieldControl
      key={field.key}
      field={field}
      value={config[field.key]}
      onChange={(value) => setField(component.id, field.key, value)}
      onReset={
        isChanged(field.key)
          ? () => setField(component.id, field.key, component.defaults[field.key])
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
          onClick={() => resetConfig(component.id)}
        >
          <RotateCcw />
          إرجاع الكل
        </Button>
        <Button variant="outline" className="flex-1" onClick={copy}>
          <Copy />
          نسخ JSON
        </Button>
      </div>
    </aside>
  );
}
