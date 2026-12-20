"use client";

import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { PageSeo, SitePage } from "@/lib/website/types";
import { MediaControl } from "./media-control";

/** Google cuts longer ones short. */
const LENGTH = { title: 60, description: 160 };

/** What search engines and shared links show for a page. Empty = written for you. */
export function SeoFields({
  page,
  onChange,
}: {
  page: SitePage;
  onChange: (seo: PageSeo | undefined) => void;
}) {
  const seo = page.seo ?? {};
  const set = (change: PageSeo) => {
    const next = Object.entries({ ...seo, ...change }).filter(([, v]) =>
      v && typeof v === "object" ? v.ar || v.en : v
    );
    onChange(next.length ? (Object.fromEntries(next) as PageSeo) : undefined);
  };
  if (page.bare)
    return (
      <p className="rounded-lg bg-muted p-3 font-sans text-xs leading-relaxed text-muted-foreground">
        هذه الصفحة لا تظهر في محركات البحث، لأنها خطوة في الحساب وليست محتوى.
      </p>
    );
  const text = (key: "title" | "description") => {
    const value = seo[key]?.ar ?? "";
    const Box = key === "title" ? Input : Textarea;
    return (
      <div className="space-y-1.5">
        <label htmlFor={`seo-${key}`} className="font-sans text-sm font-medium text-foreground">
          {key === "title" ? "العنوان" : "الوصف"}
        </label>
        <Box
          id={`seo-${key}`}
          dir="rtl"
          placeholder="يُكتب تلقائيًا"
          value={value}
          onChange={(e: { target: { value: string } }) =>
            set({ [key]: { ar: e.target.value, en: seo[key]?.en ?? "" } })
          }
        />
        <p
          className={
            value.length > LENGTH[key]
              ? "font-sans text-xs text-destructive"
              : "font-sans text-xs text-muted-foreground"
          }
        >
          {value.length > LENGTH[key]
            ? `${value.length} حرفًا. جوجل يقطع ما بعد ${LENGTH[key]} تقريبًا.`
            : `حتى ${LENGTH[key]} حرفًا.`}
        </p>
      </div>
    );
  };

  return (
    <Collapsible className="rounded-xl border border-border">
      <CollapsibleTrigger className="group flex min-h-11 w-full items-center justify-between rounded-xl px-3 font-sans text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30">
        الظهور في جوجل والمشاركة
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-4 px-3 pb-3 pt-1">
        {page.record ? (
          <p className="font-sans text-xs leading-relaxed text-muted-foreground">
            العنوان والوصف والصورة تُكتب لكل {page.record === "service" ? "خدمة" : "طبيب"} من
            بياناته.
          </p>
        ) : (
          <>
            {text("title")}
            {text("description")}
            <div className="space-y-1.5">
              <p className="font-sans text-sm font-medium text-foreground">صورة المشاركة</p>
              <MediaControl
                kind="image"
                label="صورة المشاركة"
                value={seo.imageUrl ?? null}
                onChange={(imageUrl) => set({ imageUrl })}
              />
              <p className="font-sans text-xs text-muted-foreground">
                تظهر عند إرسال الرابط على واتساب وفيسبوك. بدونها تظهر أول صورة في الصفحة.
              </p>
            </div>
          </>
        )}
        <div className="flex min-h-9 items-center justify-between gap-3">
          <label htmlFor="seo-hide" className="font-sans text-sm text-foreground">
            إخفاء من محركات البحث
          </label>
          <Switch
            id="seo-hide"
            checked={!!seo.noindex}
            onCheckedChange={(noindex) => set({ noindex })}
          />
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
