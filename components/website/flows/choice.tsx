import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Pick {
  on: boolean;
  radius: number;
  onPick: () => void;
  className?: string;
  children: ReactNode;
}

/** A small option among others: a day, a time, a branch, an answer. */
export function Choice({ on, radius, onPick, className, children }: Pick) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onPick}
      className={cn(
        "flex min-h-11 items-center justify-center gap-1 border px-4 transition-colors [transition-duration:var(--motion-fast)]",
        on
          ? "border-primary bg-primary font-bold text-primary-foreground"
          : "border-border bg-surface text-text hover:bg-secondary",
        className
      )}
      style={{ borderRadius: radius }}
    >
      {children}
    </button>
  );
}

/** A large option with a picture or more than one line. */
export function ChoiceCard({ on, radius, onPick, children }: Pick) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onPick}
      className={cn(
        "flex h-full min-h-[76px] w-full items-center gap-4 border bg-surface p-4 text-start text-text transition-[border-color,box-shadow] [transition-duration:var(--motion-fast)]",
        on
          ? "border-primary shadow-[inset_0_0_0_1px_hsl(var(--primary))]"
          : "border-border hover:border-primary"
      )}
      style={{ borderRadius: radius }}
    >
      {children}
      {on && <Check aria-hidden className="ms-auto size-5 shrink-0 text-brand-ink" />}
    </button>
  );
}
