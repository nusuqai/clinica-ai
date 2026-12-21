import type { AiKindRow } from "@clinica/core/server/services/platformAiAnalytics";
import { compact, count, duration, pct, usd } from "./format";

/**
 * What the AI did, by kind of call — and what each kind cost. Only the two
 * reply kinds spend a clinic's units; the rest the platform absorbs, which is
 * why cost per unit is higher than the reply cost alone.
 */
export default function KindBreakdown({ rows }: { rows: AiKindRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="font-sans text-sm text-muted-foreground">لا يوجد استخدام في هذه الفترة.</p>
    );
  }
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-[640px] font-sans text-sm">
        <thead>
          <tr className="border-b border-border text-xs text-muted-foreground">
            <th className="px-5 pb-2 text-start font-medium">النوع</th>
            <th className="px-3 pb-2 text-end font-medium">العمليات</th>
            <th className="px-3 pb-2 text-end font-medium">الوحدات</th>
            <th className="px-3 pb-2 text-end font-medium">التوكنز / المدة</th>
            <th className="px-3 pb-2 text-end font-medium">التكلفة</th>
            <th className="w-40 px-5 pb-2 text-start font-medium">من الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const tokens = r.inputTokens + r.cachedTokens + r.outputTokens;
            return (
              <tr key={r.kind} className="border-b border-border/60 last:border-0">
                <td className="px-5 py-3">
                  <p className="font-medium text-foreground">{r.label}</p>
                  <p className="text-xs text-muted-foreground">{r.hint}</p>
                </td>
                <td className="px-3 py-3 text-end tabular-nums text-foreground" dir="ltr">
                  {count(r.calls)}
                </td>
                <td className="px-3 py-3 text-end tabular-nums text-foreground" dir="ltr">
                  {r.units > 0 ? count(r.units) : <span className="text-muted-foreground">—</span>}
                </td>
                <td className="px-3 py-3 text-end tabular-nums text-muted-foreground" dir="ltr">
                  {tokens > 0
                    ? compact(tokens)
                    : r.audioSeconds > 0
                      ? duration(r.audioSeconds)
                      : "—"}
                </td>
                <td
                  className="px-3 py-3 text-end font-semibold tabular-nums text-foreground"
                  dir="ltr"
                >
                  {usd(r.usd)}
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-chart-1"
                        style={{ width: `${Math.max(r.share * 100, r.share > 0 ? 2 : 0)}%` }}
                      />
                    </div>
                    <span
                      className="w-10 text-end text-xs tabular-nums text-muted-foreground"
                      dir="ltr"
                    >
                      {pct(r.share)}
                    </span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
