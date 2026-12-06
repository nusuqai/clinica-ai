import { cn } from "@/lib/utils";

/**
 * One figure: a small label, the number, an optional line under it. `size`
 * sets the tier — "hero" for the few numbers a view leads with, "row" for the
 * supporting cast. Values are LTR so "$" and digits never flip.
 */
export function Figure({
  label,
  value,
  sub,
  size = "row",
  tone = "default",
  className,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  size?: "hero" | "row";
  tone?: "default" | "warning" | "danger";
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="font-sans text-xs font-medium text-muted-foreground">{label}</p>
      <p
        dir="ltr"
        className={cn(
          "mt-1 text-end font-heading font-bold tabular-nums tracking-tight",
          size === "hero" ? "text-3xl" : "text-xl",
          tone === "danger"
            ? "text-red-600"
            : tone === "warning"
              ? "text-amber-600"
              : "text-foreground"
        )}
      >
        {value}
      </p>
      {sub && <div className="mt-1 font-sans text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

/** A titled group of figures inside one card. */
export function FigureGroup({
  title,
  hint,
  children,
  className,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card p-5", className)}>
      <h2 className="font-heading text-base font-semibold text-foreground">{title}</h2>
      {hint && <p className="mt-0.5 font-sans text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
