import { AiUnitLedgerType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { Figure, FigureGroup } from "@/app/platform/_components/ai/figures";
import { count, units } from "@/app/platform/_components/ai/format";
import { DEFAULT_UNIT_PRICE } from "@/server/services/aiCredit";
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
  const [credit, movements] = await Promise.all([
    prisma.clinicAiCredit.findUnique({
      where: { clinicId },
      select: {
        unitBalance: true,
        lowUnitsThreshold: true,
        aiEnabled: true,
        replyUnitPrice: true,
        staffReplyUnitPrice: true,
        campaignUnitPrice: true,
      },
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
  const balance = credit ? credit.unitBalance.toNumber() : 0;
  const threshold = credit?.lowUnitsThreshold ?? 50;
  const prices = {
    reply: credit ? credit.replyUnitPrice.toNumber() : DEFAULT_UNIT_PRICE,
    staffReply: credit ? credit.staffReplyUnitPrice.toNumber() : DEFAULT_UNIT_PRICE,
    campaign: credit ? credit.campaignUnitPrice.toNumber() : DEFAULT_UNIT_PRICE,
  };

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
                    className={`font-semibold tabular-nums ${m.amount.gte(0) ? "text-emerald-600" : "text-red-600"}`}
                  >
                    {m.amount.gt(0) ? "+" : ""}
                    {units(m.amount.toNumber())}
                  </p>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    → {units(m.balanceAfter.toNumber())}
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
