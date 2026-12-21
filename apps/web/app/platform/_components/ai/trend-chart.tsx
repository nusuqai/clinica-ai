"use client";

import { useState } from "react";
import type { AiDayPoint } from "@clinica/core/server/services/platformAiAnalytics";
import { cn } from "@/lib/utils";
import { compact, count, usd, usdFine } from "./format";

type Measure = "units" | "usd";

const dayLabel = (d: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("ar-EG", { ...opts, timeZone: "UTC" });

/**
 * Daily consumption as columns — units or USD, one measure at a time (two
 * scales never share an axis). Time runs left to right like every other
 * figure on the console; hovering a day shows both measures for it.
 */
export default function TrendChart({ days }: { days: AiDayPoint[] }) {
  const [measure, setMeasure] = useState<Measure>("units");
  const [hover, setHover] = useState<number | null>(null);

  const value = (p: AiDayPoint) => (measure === "units" ? p.units : p.usd);
  const max = Math.max(...days.map(value), 0);
  const total = days.reduce((s, p) => s + value(p), 0);
  const fmt = measure === "units" ? compact : usd;
  const dense = days.length > 45;
  const tip = hover !== null ? days[hover] : null;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-semibold text-foreground">الاستهلاك اليومي</h2>
          <p className="font-sans text-xs text-muted-foreground">
            {measure === "units" ? "وحدات (ردود المساعد)" : "التكلفة الفعلية بالدولار"} · الإجمالي{" "}
            <span dir="ltr">{fmt(total)}</span>
          </p>
        </div>
        <div
          className="inline-flex rounded-lg bg-muted p-0.5"
          role="radiogroup"
          aria-label="المقياس"
        >
          {(
            [
              ["units", "الوحدات"],
              ["usd", "الدولار"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={measure === m}
              onClick={() => setMeasure(m)}
              className={cn(
                "h-7 rounded-md px-3 font-sans text-xs transition-colors",
                measure === m
                  ? "bg-card font-medium text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {max === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border font-sans text-sm text-muted-foreground">
          لا يوجد استهلاك في هذه الفترة
        </div>
      ) : (
        <div dir="ltr" className="relative">
          {/* Recessive scale: the peak and the baseline. */}
          <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-border" />
          <span className="pointer-events-none absolute -top-2 left-0 bg-card pe-1 font-sans text-[10px] tabular-nums text-muted-foreground">
            {fmt(max)}
          </span>
          <div
            className={cn(
              "flex h-48 items-end border-b border-border",
              dense ? "gap-px" : "gap-0.5"
            )}
            onMouseLeave={() => setHover(null)}
          >
            {days.map((p, i) => {
              const v = value(p);
              const h = max > 0 ? (v / max) * 100 : 0;
              return (
                <div
                  key={p.day}
                  className="group relative flex h-full flex-1 items-end"
                  onMouseEnter={() => setHover(i)}
                  aria-label={`${dayLabel(p.day, { day: "numeric", month: "short" })}: ${count(p.units)} وحدة، ${usdFine(p.usd)}`}
                  role="img"
                >
                  <div
                    className={cn(
                      "w-full rounded-t-[4px] transition-colors motion-reduce:transition-none",
                      hover === i ? "bg-primary" : "bg-chart-1"
                    )}
                    style={{ height: v > 0 ? `max(${h}%, 2px)` : 0 }}
                  />
                </div>
              );
            })}
          </div>
          <div
            className="mt-1.5 flex justify-between font-sans text-[10px] text-muted-foreground"
            dir="rtl"
          >
            <span>{dayLabel(days[days.length - 1].day, { day: "numeric", month: "short" })}</span>
            {days.length > 2 && (
              <span>
                {dayLabel(days[Math.floor(days.length / 2)].day, {
                  day: "numeric",
                  month: "short",
                })}
              </span>
            )}
            <span>{dayLabel(days[0].day, { day: "numeric", month: "short" })}</span>
          </div>

          {tip && hover !== null && (
            <div
              className="pointer-events-none absolute -top-2 z-10 rounded-lg border border-border bg-popover px-3 py-2 font-sans text-xs shadow-md"
              style={{
                left: `${((hover + 0.5) / days.length) * 100}%`,
                transform: `translate(${hover > days.length / 2 ? "-100%" : "0"}, -100%)`,
              }}
              dir="rtl"
            >
              <p className="mb-1 font-medium text-foreground">
                {dayLabel(tip.day, { weekday: "long", day: "numeric", month: "long" })}
              </p>
              <p className="text-muted-foreground">
                <span className="font-semibold tabular-nums text-foreground" dir="ltr">
                  {count(tip.units)}
                </span>{" "}
                وحدة ·{" "}
                <span className="font-semibold tabular-nums text-foreground" dir="ltr">
                  {usdFine(tip.usd)}
                </span>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
