"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { isHex } from "@/lib/website/colors";

/** Colour picker plus a hex box. Only complete #rrggbb values are passed on. */
export function ColorInput({
  id,
  label,
  value,
  onChange,
}: {
  id?: string;
  /** For the picker when no visible label points at `id`. */
  label?: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  const type = (raw: string) => {
    setDraft(raw);
    const hex = raw.trim().startsWith("#") ? raw.trim() : `#${raw.trim()}`;
    if (isHex(hex)) onChange(hex.toUpperCase());
  };

  return (
    <div className="flex gap-2" dir="ltr">
      <input
        type="color"
        aria-label={label ? `اختيار ${label}` : "اختيار اللون"}
        value={value.toLowerCase()}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        className="h-10 w-11 shrink-0 cursor-pointer rounded-xl border border-border bg-card p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border-0"
      />
      <Input
        id={id}
        aria-label={id ? undefined : label}
        value={draft ?? value.toUpperCase()}
        maxLength={7}
        spellCheck={false}
        aria-invalid={draft !== null && !isHex(draft.startsWith("#") ? draft : `#${draft}`)}
        onChange={(e) => type(e.target.value)}
        onBlur={() => setDraft(null)}
        className="tabular-nums"
      />
    </div>
  );
}
