"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";

/** A slider for feel and a box for the exact number. */
export function NumberControl({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}) {
  // While typing, the box may hold something out of range ("1" on the way to
  // "120"); the value only follows once it is valid, and the box settles on blur.
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        dir="rtl"
        aria-label={label}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-9 min-w-0 flex-1 cursor-pointer accent-primary"
      />
      <div className="relative w-[84px] shrink-0" dir="ltr">
        <Input
          id={id}
          inputMode="decimal"
          value={draft ?? String(value)}
          onChange={(e) => {
            setDraft(e.target.value);
            const n = Number(e.target.value);
            if (e.target.value.trim() && n >= min && n <= max) onChange(n);
          }}
          onBlur={() => {
            const n = Number(draft);
            if (draft?.trim() && Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
            setDraft(null);
          }}
          className="h-9 pe-8 tabular-nums"
        />
        {unit && (
          <span className="pointer-events-none absolute inset-y-0 end-2.5 flex items-center font-sans text-xs text-muted-foreground">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}
