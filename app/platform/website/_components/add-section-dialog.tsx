"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { isEmptySection } from "@/components/website/define";
import { GROUPS, SITE_COMPONENTS } from "@/components/website/registry";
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
import type { RecordKind, SiteData, SiteSection } from "@/lib/website/types";

const POOL = SITE_COMPONENTS.filter((c) => c.group !== "frame" && !c.retired);
const POOL_GROUPS = GROUPS.filter((g) => POOL.some((c) => c.group === g.id));

/** The component pool: pick a component, or one of its ready shapes. */
export function AddSectionDialog({
  data,
  record,
  onAdd,
}: {
  data: SiteData;
  /** What the open page is about, if it is a details page. */
  record?: RecordKind;
  onAdd: (section: SiteSection) => void;
}) {
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState(POOL_GROUPS[0].id);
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
            {POOL_GROUPS.map((g) => (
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
            {POOL.filter((c) => c.group === group && (!c.only || c.only === record)).map((c) => (
              <li key={c.id} className="py-4 first:pt-0">
                <h3 className="font-heading text-base font-bold text-foreground">{c.name}</h3>
                <p className="mt-0.5 font-sans text-[13px] leading-relaxed text-muted-foreground">
                  {c.description}
                </p>
                {isEmptySection(c, { component: c.id }, data) && (
                  <p className="mt-1 font-sans text-[13px] text-destructive">
                    بيانات العيادة لا تحتوي على ما يعرضه هذا القسم. أضفه ثم اختر «محتوى خاص».
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {c.variants
                    .filter((v) => !v.retired)
                    .map((v) => (
                      <Button
                        key={v.id}
                        variant="outline"
                        size="sm"
                        aria-label={`إضافة ${c.name}: ${v.name}`}
                        onClick={() => add({ component: c.id, variant: v.id })}
                      >
                        <Plus />
                        {v.name}
                      </Button>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}
