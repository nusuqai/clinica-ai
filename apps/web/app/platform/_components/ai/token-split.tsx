import type { AiAnalytics } from "@clinica/core/server/services/platformAiAnalytics";
import { compact, pct, usd } from "./format";

/**
 * Where the tokens went — fresh input, input served from the provider's cache
 * (billed at a fraction), and generated output — as one split bar with a
 * legend that carries the numbers (the series hues are too light to be read
 * as text, so they never are).
 */
export default function TokenSplit({ tokens }: { tokens: AiAnalytics["tokens"] }) {
  const parts = [
    {
      key: "input",
      label: "إدخال",
      hint: "سياق جديد",
      value: tokens.input,
      cost: tokens.inputUsd,
      swatch: "bg-chart-1",
    },
    {
      key: "output",
      label: "إخراج",
      hint: "نص الرد المولَّد",
      value: tokens.output,
      cost: tokens.outputUsd,
      swatch: "bg-chart-2",
    },
    {
      key: "cached",
      label: "إدخال مخزّن مؤقتاً",
      hint: "سياق مكرر بسعر مخفّض",
      value: tokens.cached,
      cost: tokens.cachedUsd,
      swatch: "bg-chart-3",
    },
  ];
  const total = parts.reduce((s, p) => s + p.value, 0);

  if (total === 0) {
    return <p className="font-sans text-sm text-muted-foreground">لا توجد توكنز في هذه الفترة.</p>;
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-sans text-xs text-muted-foreground">إجمالي التوكنز</p>
        <p className="font-heading text-2xl font-bold tabular-nums text-foreground" dir="ltr">
          {compact(total)}
        </p>
      </div>
      <div className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full" dir="ltr">
        {parts.map(
          (p) =>
            p.value > 0 && (
              <div
                key={p.key}
                className={`${p.swatch} h-full first:rounded-s-full last:rounded-e-full`}
                style={{ flexGrow: p.value }}
              />
            )
        )}
      </div>
      <ul className="mt-4 space-y-3">
        {parts.map((p) => (
          <li key={p.key} className="flex items-start gap-3 font-sans text-sm">
            <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-sm ${p.swatch}`} />
            <div className="min-w-0 flex-1">
              <p className="text-foreground">{p.label}</p>
              <p className="text-xs text-muted-foreground">{p.hint}</p>
            </div>
            <div className="text-end" dir="ltr">
              <p className="font-semibold tabular-nums text-foreground">{compact(p.value)}</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {pct(p.value / total)} · {usd(p.cost)}
              </p>
            </div>
          </li>
        ))}
      </ul>
      {tokens.cacheHitRate !== null && (
        <p className="mt-4 border-t border-border pt-3 font-sans text-xs text-muted-foreground">
          نسبة الإدخال المخزّن مؤقتاً{" "}
          <span className="font-semibold text-foreground" dir="ltr">
            {pct(tokens.cacheHitRate)}
          </span>{" "}
          — كلما ارتفعت انخفضت تكلفة كل رد.
        </p>
      )}
    </div>
  );
}
