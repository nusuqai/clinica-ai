"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarRange } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { ar } from "react-day-picker/locale";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import {
  RANGE_PRESETS,
  aiRangeParams,
  formatAiRange,
  type AiRange,
} from "@clinica/core/lib/platform/ai-range";

const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromKey = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/**
 * The window every figure below it reports on: four presets and a custom
 * calendar range. Writes to the URL (keeping the other params, e.g. the tab),
 * so the server renders the window and the link can be shared.
 */
export default function RangePicker({ range }: { range: AiRange }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>({
    from: fromKey(range.from),
    to: fromKey(range.to),
  });

  const go = (next: Record<string, string>) => {
    const sp = new URLSearchParams(params.toString());
    ["range", "from", "to"].forEach((k) => sp.delete(k));
    Object.entries(next).forEach(([k, v]) => sp.set(k, v));
    start(() => router.push(`${pathname}?${sp.toString()}`, { scroll: false }));
  };

  const applyCustom = () => {
    if (!draft?.from) return;
    const from = toKey(draft.from);
    const to = toKey(draft.to ?? draft.from);
    setOpen(false);
    go(aiRangeParams({ preset: "custom", from, to }));
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        role="radiogroup"
        aria-label="الفترة"
        className="inline-flex items-center rounded-xl border border-border bg-card p-1"
      >
        {RANGE_PRESETS.map((p) => {
          const active = range.preset === p.value;
          return (
            <button
              key={p.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => !active && go(aiRangeParams({ preset: p.value, from: "", to: "" }))}
              className={cn(
                "h-8 rounded-lg px-3 font-sans text-sm transition-colors",
                active
                  ? "bg-primary font-medium text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {p.label}
            </button>
          );
        })}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              role="radio"
              aria-checked={range.preset === "custom"}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 font-sans text-sm transition-colors",
                range.preset === "custom"
                  ? "bg-primary font-medium text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <CalendarRange className="h-4 w-4" />
              مخصّص
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto p-0">
            <Calendar
              mode="range"
              locale={ar}
              dir="rtl"
              numberOfMonths={2}
              selected={draft}
              onSelect={setDraft}
              defaultMonth={draft?.from}
              disabled={{ after: new Date() }}
            />
            <div className="flex items-center justify-end gap-2 border-t border-border p-3">
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                إلغاء
              </Button>
              <Button size="sm" disabled={!draft?.from} onClick={applyCustom}>
                تطبيق
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
      <span className="inline-flex items-center gap-2 font-sans text-sm text-muted-foreground">
        {formatAiRange(range)}
        {pending && <Spinner className="h-3.5 w-3.5" />}
      </span>
    </div>
  );
}
