"use client";

import { Building2, UserRound } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export type ClinicKindValue = "CENTER" | "SOLO_DOCTOR";

export const KIND_LABELS: Record<ClinicKindValue, string> = {
  CENTER: "مركز طبي",
  SOLO_DOCTOR: "عيادة طبيب واحد",
};

const OPTIONS = [
  { value: "CENTER", icon: Building2, hint: "عدة أطباء وتخصصات وفروع" },
  { value: "SOLO_DOCTOR", icon: UserRound, hint: "طبيب واحد فقط تعرضه الصفحة والمساعد" },
] as const;

/** CENTER / SOLO_DOCTOR as two cards. Radix single toggle can be cleared — ignored. */
export function KindPicker({
  value,
  onChange,
  disabled,
}: {
  value: ClinicKindValue;
  onChange: (kind: ClinicKindValue) => void;
  disabled?: boolean;
}) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      disabled={disabled}
      onValueChange={(v) => v && v !== value && onChange(v as ClinicKindValue)}
      className="grid grid-cols-2 gap-2"
    >
      {OPTIONS.map(({ value: v, icon: Icon, hint }) => (
        <ToggleGroupItem
          key={v}
          value={v}
          className="h-auto flex-col items-start gap-1 rounded-xl border border-border bg-card px-3 py-2.5 text-start data-[state=on]:border-accent data-[state=on]:bg-accent/10 data-[state=on]:text-foreground"
        >
          <span className="flex items-center gap-2 font-sans text-sm font-semibold">
            <Icon className="h-4 w-4" />
            {KIND_LABELS[v]}
          </span>
          <span className="font-sans text-xs font-normal text-muted-foreground">{hint}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
