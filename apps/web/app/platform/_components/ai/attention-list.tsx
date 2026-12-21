import Link from "next/link";
import { AlertOctagon, BatteryLow, PowerOff } from "lucide-react";
import type { AiClinicRow } from "@clinica/core/server/services/platformAiAnalytics";
import { ClinicLogo } from "@/components/general/clinic-logo";
import { count, decimal } from "./format";

/**
 * Active clinics whose AI is, or is about to be, not answering patients: out
 * of units, under their alert threshold (or under a week of runway), or with
 * the assistant switched off. Worst first. Each row opens the clinic's Units tab.
 */
export default function AttentionList({ clinics }: { clinics: AiClinicRow[] }) {
  const items = clinics
    .filter((c) => c.isActive)
    .map((c) => {
      if (c.outOfUnits && c.aiEnabled)
        return {
          c,
          rank: 0,
          icon: AlertOctagon,
          tone: "text-red-600 bg-red-500/10",
          text: "نفدت الوحدات — المساعد لا يرد",
        };
      if (!c.aiEnabled)
        return {
          c,
          rank: 2,
          icon: PowerOff,
          tone: "text-muted-foreground bg-muted",
          text: "المساعد موقوف من العيادة",
        };
      if (c.lowUnits || (c.runwayDays !== null && c.runwayDays < 7))
        return {
          c,
          rank: 1,
          icon: BatteryLow,
          tone: "text-amber-600 bg-amber-500/10",
          text:
            c.runwayDays !== null
              ? `${count(c.unitBalance)} وحدة — تكفي ~${decimal(c.runwayDays)} يوماً`
              : `${count(c.unitBalance)} وحدة — تحت حد التنبيه`,
        };
      return null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.rank - b.rank || a.c.unitBalance - b.c.unitBalance);

  if (items.length === 0) {
    return (
      <p className="font-sans text-sm text-muted-foreground">
        كل العيادات النشطة لديها رصيد كافٍ والمساعد يعمل.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border/60">
      {items.map(({ c, icon: Icon, tone, text }) => (
        <li key={c.clinicId}>
          <Link
            href={`/platform/clinics/${c.clinicId}?tab=units`}
            className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/60"
          >
            <ClinicLogo
              src={c.logoUrl}
              name={c.name}
              className="h-8 w-8 rounded-lg"
              fallbackClassName="rounded-lg"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-sans text-sm font-medium text-foreground">{c.name}</p>
              <p className="truncate font-sans text-xs text-muted-foreground">{text}</p>
            </div>
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tone}`}
            >
              <Icon className="h-4 w-4" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
