"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { SiteClinicKind } from "@/lib/site/sections";
import { templatesFor } from "@/lib/site/templates";
import { createSiteAction } from "@/server/actions/site";
import { TemplateCards } from "./panel-design";

// The first step of a clinic's website: choose the template it starts from and
// the language(s) it is written in. Both can be changed later.

type Languages = "ar" | "en" | "both";

const LOCALES: Record<Languages, { default: string; enabled: string[] }> = {
  ar: { default: "ar", enabled: ["ar"] },
  en: { default: "en", enabled: ["en"] },
  both: { default: "ar", enabled: ["ar", "en"] },
};

export function SiteStart({
  clinic,
  legacy,
}: {
  clinic: { id: string; kind: SiteClinicKind };
  /** The clinic still shows the older shared landing page to visitors. */
  legacy: boolean;
}) {
  const router = useRouter();
  const [template, setTemplate] = useState(templatesFor(clinic.kind)[0]?.key ?? "");
  const [languages, setLanguages] = useState<Languages>("ar");
  const [creating, setCreating] = useState(false);

  async function create() {
    setCreating(true);
    const res = await createSiteAction({
      clinicId: clinic.id,
      templateKey: template,
      locales: LOCALES[languages],
    });
    if (!res.ok) {
      setCreating(false);
      return void toast.error(res.error);
    }
    router.refresh();
  }

  return (
    <section className="max-w-3xl rounded-2xl border border-border bg-card p-5">
      <h2 className="font-heading text-base font-semibold text-foreground">موقع العيادة</h2>
      <p className="mt-0.5 font-sans text-xs leading-relaxed text-muted-foreground">
        اختر القالب الذي يبدأ منه الموقع. يمتلئ تلقائياً ببيانات العيادة: الخدمات والأسعار والأطباء
        والفروع والمواعيد.{" "}
        {legacy
          ? "يبقى الزوار على الصفحة الحالية للعيادة حتى تنشر الموقع الجديد."
          : "يرى الزوار صفحة «الموقع قيد الإنشاء» حتى تنشر الموقع."}
      </p>

      <div className="mt-5">
        <TemplateCards kind={clinic.kind} selected={template} onSelect={setTemplate} />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
        <div className="flex items-center gap-3">
          <span className="font-sans text-xs font-medium text-foreground">لغة الموقع</span>
          <ToggleGroup
            type="single"
            size="sm"
            aria-label="لغة الموقع"
            value={languages}
            onValueChange={(v) => v && setLanguages(v as Languages)}
            className="rounded-lg border border-border bg-muted/40 p-0.5"
          >
            {(
              [
                ["ar", "العربية"],
                ["en", "English"],
                ["both", "اللغتان"],
              ] as const
            ).map(([value, label]) => (
              <ToggleGroupItem
                key={value}
                value={value}
                className="h-7 rounded-md px-3 text-xs data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm"
              >
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <Button type="button" loading={creating} disabled={!template} onClick={create}>
          بدء بناء الموقع
        </Button>
      </div>
    </section>
  );
}
