import { cn } from "@/lib/utils";

/**
 * A clinic's remaining AI units as a number with its state: plain when
 * healthy, amber when at or under the clinic's alert threshold, red when out
 * (the agent has stopped answering). AI switched off says so instead — a
 * balance is beside the point when nothing is spending it.
 */
export function UnitsMeter({
  balance,
  threshold,
  aiEnabled,
  className,
}: {
  balance: number;
  threshold: number;
  aiEnabled: boolean;
  className?: string;
}) {
  const out = balance <= 0;
  const low = !out && balance <= threshold;
  return (
    <span className={cn("inline-flex items-baseline gap-2", className)}>
      <span
        className={cn(
          "font-heading text-sm font-bold tabular-nums",
          out ? "text-red-600" : low ? "text-amber-600" : "text-foreground"
        )}
      >
        {balance.toLocaleString("en-US")}
      </span>
      <span className="font-sans text-xs text-muted-foreground">
        {!aiEnabled ? "· المساعد موقوف" : out ? "· نفدت" : low ? "· منخفضة" : "وحدة"}
      </span>
    </span>
  );
}
