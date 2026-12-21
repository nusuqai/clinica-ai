import { AiUnitLedgerType } from "@prisma/client";
import { prisma } from "@clinica/core/lib/prisma";
import { Figure, FigureGroup } from "@/app/platform/_components/ai/figures";
import { count } from "@/app/platform/_components/ai/format";
import CreditManager from "./credit-manager";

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
  const [credit, movements] = await Promise.all([
    prisma.clinicAiCredit.findUnique({
      where: { clinicId },
      select: { unitBalance: true, lowUnitsThreshold: true, aiEnabled: true },
    }),
    prisma.aiUnitLedger.findMany({
      where: { clinicId, type: { not: AiUnitLedgerType.USAGE } },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        type: true,
        amount: true,
        balanceAfter: true,
        note: true,
        createdAt: true,
      },
    }),
  ]);
  const balance = credit?.unitBalance ?? 0;
  const threshold = credit?.lowUnitsThreshold ?? 50;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <FigureGroup title="الرصيد" hint="وحدة واحدة لكل رد يرسله المساعد" className="xl:col-span-2">
        <div className="mb-6 grid grid-cols-2 gap-4">
          <Figure
            size="hero"
            label="الوحدات المتبقية"
            value={count(balance)}
            tone={balance <= 0 ? "danger" : balance <= threshold ? "warning" : "default"}
            sub={!credit?.aiEnabled ? "المساعد موقوف في هذه العيادة" : undefined}
          />
          <Figure label="حد التنبيه" value={count(threshold)} sub="يرى مدير العيادة تنبيهاً تحته" />
        </div>
        <div className="border-t border-border pt-5">
          <CreditManager clinicId={clinicId} currentLowUnitsThreshold={threshold} />
          <p className="mt-3 font-sans text-xs text-muted-foreground">
            «إضافة» تمنح وحدات جديدة، و«تعديل» تصحيح بالموجب أو السالب (مثل استرداد ردود فاشلة).
          </p>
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
                    {m.createdAt.toLocaleDateString("ar-EG", {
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
                    {count(m.amount)}
                  </p>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    → {count(m.balanceAfter)}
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
