import type { LucideIcon } from "lucide-react";

// Not a client module on purpose: server pages (the patient's appointment page)
// pass it an icon component, which can't cross into a "use client" file.

/** Empty state shared by the history tabs. */
export function HistoryEmpty({
  icon: Icon,
  text,
  hint,
}: {
  icon: LucideIcon;
  text: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[20px] border border-dashed border-accent/40 bg-surface px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white">
        <Icon className="h-6 w-6" />
      </span>
      <p className="mt-2 font-heading text-base font-semibold text-heading">{text}</p>
      {hint && <p className="font-sans text-sm text-text/55">{hint}</p>}
    </div>
  );
}
