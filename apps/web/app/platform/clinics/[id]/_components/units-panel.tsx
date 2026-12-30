import { AiUnitLedgerType } from "@prisma/client";
import type { clinicUnitsTab } from "@clinica/core/server/screens/platform";
import { load, route } from "@/lib/api";
import { Figure, FigureGroup } from "@/app/platform/_components/ai/figures";
import { count, units } from "@/app/platform/_components/ai/format";
import CreditManager from "./credit-manager";
import UnitPricesForm from "./unit-prices-form";

const TYPE_LABEL: Record<AiUnitLedgerType, string> = {
  [AiUnitLedgerType.TOPUP]: "إضافة",
  [AiUnitLedgerType.ADJUSTMENT]: "تعديل",
  [AiUnitLedgerType.USAGE]: "استهلاك",
};

/**
 * The clinic's unit meter: the balance, the controls that change it, and the
 * recent grants and corrections (per-reply usage rows are left out — the AI
 * tab is where consumption is read).
 */
export default async function UnitsPanel({ clinicId }: { clinicId: string }) {
  const {
    unitBalance: balance,
    lowUnitsThreshold: threshold,
    aiEnabled,
    prices,
    movements,
  } = await load<typeof clinicUnitsTab>(route`platform/clinics/${clinicId}/units`);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <FigureGroup
        title="الرصيد"
        hint="كل رد أو رسالة حملة يخصم سعره من الرصيد"
        className="xl:col-span-2"
      >
        <div className="mb-6 grid grid-cols-2 gap-4">
          <Figure
            size="hero"
            label="الوحدات المتبقية"
            value={units(balance)}
            tone={balance <= 0 ? "danger" : balance <= threshold ? "warning" : "default"}
            sub={!aiEnabled ? "المساعد موقوف في هذه العيادة" : undefined}
          />
          <Figure label="حد التنبيه" value={count(threshold)} sub="يرى مدير العيادة تنبيهاً تحته" />
        </div>
        <div className="border-t border-border pt-5">
          <CreditManager clinicId={clinicId} currentLowUnitsThreshold={threshold} />
          <p className="mt-3 font-sans text-xs text-muted-foreground">
            «إضافة» تمنح وحدات جديدة، و«تعديل» تصحيح بالموجب أو السالب (مثل استرداد ردود فاشلة).
          </p>
        </div>
        <div className="mt-5 border-t border-border pt-5">
          <p className="mb-3 font-sans text-sm font-medium text-foreground">
            سعر كل عملية بالوحدات
          </p>
          <UnitPricesForm clinicId={clinicId} {...prices} />
        </div>
      </FigureGroup>

      <FigureGroup title="آخر الحركات" hint="الإضافات والتعديلات">
        {movements.length === 0 ? (
          <p className="font-sans text-sm text-muted-foreground">لم تُمنح وحدات بعد.</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {movements.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-3 py-2.5 font-sans text-sm"
              >
                <div className="min-w-0">
                  <p className="text-foreground">{TYPE_LABEL[m.type]}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {new Date(m.createdAt).toLocaleDateString("ar-EG", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "Africa/Cairo",
                    })}
                    {m.note ? ` · ${m.note}` : ""}
                  </p>
                </div>
                <div className="text-end" dir="ltr">
                  <p
                    className={`font-semibold tabular-nums ${m.amount >= 0 ? "text-emerald-600" : "text-red-600"}`}
                  >
                    {m.amount > 0 ? "+" : ""}
                    {units(m.amount)}
                  </p>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    → {units(m.balanceAfter)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </FigureGroup>
    </div>
  );
}
