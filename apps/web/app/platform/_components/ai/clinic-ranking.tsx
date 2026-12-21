"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from "lucide-react";
import type { AiClinicRow } from "@clinica/core/server/services/platformAiAnalytics";
import { cn } from "@/lib/utils";
import { ClinicLogo } from "@/components/general/clinic-logo";
import { count, decimal, usd, usdFine } from "./format";

type Metric = "units" | "usd" | "balance";

const METRICS: { value: Metric; label: string }[] = [
  { value: "units", label: "الوحدات المستهلكة" },
  { value: "usd", label: "التكلفة بالدولار" },
  { value: "balance", label: "الرصيد المتبقي" },
];

const SHOW = 10;

/**
 * Clinics ranked by one measure, highest or lowest first. Consumption ranks
 * cover the selected window; balance is the meter right now. The bar is
 * relative to the top row, so the shape of the list reads at a glance.
 */
export default function ClinicRanking({ clinics }: { clinics: AiClinicRow[] }) {
  const [metric, setMetric] = useState<Metric>("units");
  const [lowest, setLowest] = useState(false);
  const [all, setAll] = useState(false);

  const value = (c: AiClinicRow) =>
    metric === "units" ? c.units : metric === "usd" ? c.usd : c.unitBalance;
  // Lowest consumption only means something among clinics that are live.
  const pool = clinics.filter((c) => c.isActive);
  const sorted = [...pool].sort((a, b) => (lowest ? value(a) - value(b) : value(b) - value(a)));
  const rows = all ? sorted : sorted.slice(0, SHOW);
  const max = Math.max(...pool.map(value), 0);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap rounded-lg bg-muted p-0.5"
          role="radiogroup"
          aria-label="رتّب حسب"
        >
          {METRICS.map((m) => (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={metric === m.value}
              onClick={() => setMetric(m.value)}
              className={cn(
                "h-8 rounded-md px-3 font-sans text-sm transition-colors",
                metric === m.value
                  ? "bg-card font-medium text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setLowest((v) => !v)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 font-sans text-sm text-foreground hover:bg-muted"
        >
          {lowest ? (
            <ArrowUpNarrowWide className="h-4 w-4" />
          ) : (
            <ArrowDownWideNarrow className="h-4 w-4" />
          )}
          {lowest ? "الأقل أولاً" : "الأعلى أولاً"}
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="font-sans text-sm text-muted-foreground">لا توجد عيادات نشطة.</p>
      ) : (
        <ol className="space-y-1">
          {rows.map((c, i) => {
            const v = value(c);
            return (
              <li key={c.clinicId}>
                <Link
                  href={`/platform/clinics/${c.clinicId}?tab=ai`}
                  className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/60"
                >
                  <span className="text-center font-sans text-xs tabular-nums text-muted-foreground">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <ClinicLogo
                        src={c.logoUrl}
                        name={c.name}
                        className="h-6 w-6 rounded-md"
                        fallbackClassName="rounded-md [&_svg]:h-3.5 [&_svg]:w-3.5"
                      />
                      <span className="truncate font-sans text-sm font-medium text-foreground">
                        {c.name}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          metric === "balance" && c.outOfUnits
                            ? "bg-red-500"
                            : metric === "balance" && c.lowUnits
                              ? "bg-amber-500"
                              : "bg-chart-1"
                        )}
                        style={{
                          width: max > 0 ? `${Math.max((v / max) * 100, v > 0 ? 1 : 0)}%` : 0,
                        }}
                      />
                    </div>
                  </div>
                  <div className="min-w-[7.5rem] text-end" dir="ltr">
                    <p className="font-sans text-sm font-semibold tabular-nums text-foreground">
                      {metric === "usd" ? usd(v) : count(v)}
                    </p>
                    <p
                      className="font-sans text-[11px] tabular-nums text-muted-foreground"
                      dir="rtl"
                    >
                      {metric === "units" && (
                        <>
                          <span dir="ltr">{usd(c.usd)}</span> · {count(c.conversations)} محادثة
                        </>
                      )}
                      {metric === "usd" && (
                        <>
                          {count(c.units)} وحدة ·{" "}
                          <span dir="ltr">
                            {c.usdPerUnit !== null ? usdFine(c.usdPerUnit) : "—"}
                          </span>{" "}
                          للوحدة
                        </>
                      )}
                      {metric === "balance" &&
                        (c.runwayDays !== null
                          ? `يكفي ~${decimal(c.runwayDays)} يوماً`
                          : "لا استهلاك في الفترة")}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      )}

      {sorted.length > SHOW && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="mt-3 font-sans text-sm text-primary hover:underline"
        >
          {all ? "عرض أول ١٠ فقط" : `عرض كل العيادات (${count(sorted.length)})`}
        </button>
      )}
    </div>
  );
}
