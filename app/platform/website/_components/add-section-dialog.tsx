"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { CATEGORIES, SITE_COMPONENTS } from "@/components/website/registry";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { SiteData, SiteSection } from "@/lib/website/types";

const POOL = SITE_COMPONENTS.filter((c) => c.category !== "header" && c.category !== "footer");
const GROUPS = CATEGORIES.filter((g) => POOL.some((c) => c.category === g.id));

/** The component pool: pick a component, or one of its ready shapes. */
export function AddSectionDialog({
  data,
  onAdd,
}: {
  data: SiteData;
  onAdd: (section: SiteSection) => void;
}) {
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState(GROUPS[0].id);
  const add = (section: SiteSection) => {
    onAdd(section);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full">
          <Plus />
          إضافة قسم
        </Button>
      </DialogTrigger>
      <DialogContent dir="rtl" className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>إضافة قسم</DialogTitle>
          <DialogDescription>
            اختر الشكل الذي تبدأ به. كل شيء فيه قابل للتغيير بعد ذلك.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-[170px_1fr]">
          <nav aria-label="أنواع الأقسام" className="flex flex-wrap gap-0.5 md:flex-col">
            {GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={g.id === group}
                onClick={() => setGroup(g.id)}
                className={cn(
                  "min-h-10 rounded-lg px-3 text-start font-sans text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                  g.id === group
                    ? "bg-primary font-medium text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                )}
              >
                {g.label}
              </button>
            ))}
          </nav>
          <ul className="max-h-[60vh] divide-y divide-border overflow-y-auto pe-2">
            {POOL.filter((c) => c.category === group).map((c) => (
              <li key={c.id} className="py-4 first:pt-0">
                <h3 className="font-heading text-base font-bold text-foreground">{c.name}</h3>
                <p className="mt-0.5 font-sans text-[13px] leading-relaxed text-muted-foreground">
                  {c.description}
                </p>
                {c.needs && !data[c.needs].length && (
                  <p className="mt-1 font-sans text-[13px] text-destructive">
                    لن يظهر الآن: بيانات العيادة لا تحتوي على ما يعرضه هذا القسم.
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {c.variants ? (
                    c.variants.map((v) => (
                      <Button
                        key={v.id}
                        variant="outline"
                        size="sm"
                        aria-label={`إضافة ${c.name}: ${v.name}`}
                        onClick={() => add({ component: c.id, config: v.config })}
                      >
                        <Plus />
                        {v.name}
                      </Button>
                    ))
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`إضافة ${c.name}`}
                      onClick={() => add({ component: c.id })}
                    >
                      <Plus />
                      إضافة
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}
