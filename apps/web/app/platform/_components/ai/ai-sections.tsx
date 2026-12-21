import type { AiAnalytics } from "@clinica/core/server/services/platformAiAnalytics";
import { Figure, FigureGroup } from "./figures";
import TrendChart from "./trend-chart";
import KindBreakdown from "./kind-breakdown";
import TokenSplit from "./token-split";
import { compact, count, decimal, pct, usd, usdFine } from "./format";

// The building blocks of an AI-consumption view. The platform page arranges
// them across tabs; a clinic's AI tab stacks them for that clinic alone. Same
// figures, same definitions, either way.

/** The four numbers a view leads with. */
export function HeadlineFigures({ a }: { a: AiAnalytics }) {
  return (
    <section className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-4">
      <div className="bg-card p-5">
        <Figure
          size="hero"
          label="الوحدات المستهلكة"
          value={count(a.units.consumed)}
          sub={`= ردود المساعد · ${count(a.replies.patient)} للمرضى${a.replies.staff ? ` و${count(a.replies.staff)} للفريق` : ""}`}
        />
      </div>
      <div className="bg-card p-5">
        <Figure
          size="hero"
          label="التكلفة الفعلية"
          value={usd(a.cost.usd)}
          sub="كل العمليات، بما فيها الصوت والصور"
        />
      </div>
      <div className="bg-card p-5">
        <Figure
          size="hero"
          label="تكلفة الوحدة الفعلية"
          value={a.cost.usdPerUnit !== null ? usdFine(a.cost.usdPerUnit) : "—"}
          sub="إجمالي التكلفة ÷ الوحدات"
        />
      </div>
      <div className="bg-card p-5">
        <Figure
          size="hero"
          label="المحادثات"
          value={count(a.conversations.count)}
          sub={`جلسات ردّ فيها المساعد · ${count(a.conversations.threads)} مريض`}
        />
      </div>
    </section>
  );
}

/** Daily trend beside the unit ledger for the window. */
export function TrendAndUnits({ a, scope }: { a: AiAnalytics; scope: "platform" | "clinic" }) {
  const runway = a.units.runwayDays;
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <section className="rounded-2xl border border-border bg-card p-5 xl:col-span-2">
        <TrendChart days={a.byDay} />
      </section>
      <FigureGroup
        title="رصيد الوحدات"
        hint={scope === "platform" ? "مجموع أرصدة كل العيادات" : "الوحدة = رد واحد من المساعد"}
      >
        <div className="space-y-4">
          <Figure
            size="hero"
            label="المتبقي الآن"
            value={count(a.units.balance)}
            tone={
              a.units.balance <= 0
                ? "danger"
                : runway !== null && runway < 7
                  ? "warning"
                  : "default"
            }
            sub={
              runway !== null ? (
                <>
                  يكفي نحو <span className="font-semibold text-foreground">{decimal(runway)}</span>{" "}
                  يوماً بمعدل هذه الفترة
                </>
              ) : (
                "لا استهلاك في الفترة لتقدير المدة"
              )
            }
          />
          <div className="grid grid-cols-2 gap-4 border-t border-border pt-4">
            <Figure label="مُنحت في الفترة" value={count(a.units.granted)} />
            <Figure label="متوسط يومي" value={decimal(a.units.avgPerDay)} />
            {a.units.adjusted !== 0 && (
              <Figure
                label="تعديلات يدوية"
                value={`${a.units.adjusted > 0 ? "+" : ""}${count(a.units.adjusted)}`}
              />
            )}
          </div>
        </div>
      </FigureGroup>
    </div>
  );
}

/** What one conversation costs — the number to price a plan against. */
export function ConversationEconomics({ a, className }: { a: AiAnalytics; className?: string }) {
  const c = a.conversations;
  return (
    <FigureGroup
      title="اقتصاديات المحادثة"
      hint="المحادثة = جلسة ردّ فيها المساعد على مريض مرة واحدة على الأقل"
      className={className}
    >
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-4">
        <Figure label="وحدات لكل محادثة" value={c.avgUnits !== null ? decimal(c.avgUnits) : "—"} />
        <Figure
          label="توكنز لكل محادثة"
          value={c.avgTokens !== null ? compact(c.avgTokens) : "—"}
        />
        <Figure
          label="تكلفة المحادثة"
          value={c.avgUsd !== null ? usdFine(c.avgUsd) : "—"}
          sub="شاملة الصوت والصور والتلخيص"
        />
        <Figure
          label="تحويل إلى الفريق"
          value={a.handoffs.rate !== null ? pct(a.handoffs.rate) : "—"}
          sub={`${count(a.handoffs.count)} تحويل`}
        />
      </div>
    </FigureGroup>
  );
}

/** Usage by kind and the token split, side by side. */
export function CostDetail({ a }: { a: AiAnalytics }) {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <FigureGroup
        title="حسب نوع الاستخدام"
        hint="الردود فقط تخصم وحدات؛ باقي العمليات تتحملها المنصة"
        className="xl:col-span-2"
      >
        <KindBreakdown rows={a.byKind} />
      </FigureGroup>
      <FigureGroup title="التوكنز" hint="كل العمليات النصية في الفترة">
        <TokenSplit tokens={a.tokens} />
      </FigureGroup>
    </div>
  );
}

/** Clinic scope: replies per AI employee. */
export function ByAgent({ a }: { a: AiAnalytics }) {
  if (a.byAgent.length === 0) return null;
  const max = Math.max(...a.byAgent.map((x) => x.units), 1);
  return (
    <FigureGroup title="حسب الموظف الآلي" hint="الردود التي أرسلها كل موظف في الفترة">
      <ul className="space-y-3">
        {a.byAgent.map((x) => (
          <li key={x.name} className="font-sans text-sm">
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <span className="text-foreground">{x.name}</span>
              <span className="tabular-nums text-muted-foreground" dir="ltr">
                <span className="font-semibold text-foreground">{count(x.units)}</span> ·{" "}
                {usd(x.usd)}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-chart-1"
                style={{ width: `${(x.units / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </FigureGroup>
  );
}
