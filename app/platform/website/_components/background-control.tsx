"use client";

import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  TONES,
  backgroundWarning,
  gradientCss,
  readableOn,
  toneColors,
} from "@/lib/website/colors";
import type { Background, Palette, Tone } from "@/lib/website/types";
import { ColorInput } from "./color-input";
import { GradientEditor } from "./gradient-editor";
import { useStudio } from "./studio-provider";

const toneImage = (palette: Palette, tone: Tone) => {
  const slot = tone.startsWith("gradient-") ? tone.slice("gradient-".length) : null;
  return slot
    ? gradientCss({
        ...palette.gradients[slot as keyof Palette["gradients"]],
        stops: toneColors(palette, tone),
      })
    : undefined;
};

/** A background from the palette, or an exact colour or gradient. */
export function BackgroundControl({
  id,
  value,
  onChange,
}: {
  id: string;
  value: Background;
  onChange: (value: Background) => void;
}) {
  // The colours of the mode being edited.
  const palette = useStudio().schemePalette;
  const warning = backgroundWarning(value);

  const switchTo = (type: string) => {
    if (type === "tone") onChange({ type, tone: "surface" });
    if (type === "color") onChange({ type, color: palette.primary, text: null });
    if (type === "gradient") onChange({ type, gradient: palette.gradients.brand, text: null });
  };

  return (
    <div className="space-y-3">
      <Select dir="rtl" value={value.type} onValueChange={switchTo}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="tone">من لوحة الألوان</SelectItem>
          <SelectItem value="color">لون محدد</SelectItem>
          <SelectItem value="gradient">تدرج محدد</SelectItem>
        </SelectContent>
      </Select>

      {value.type === "tone" && (
        <div role="group" aria-label="خلفيات اللوحة" className="grid grid-cols-4 gap-2">
          {TONES.map((tone) => {
            const active = value.tone === tone.value;
            return (
              <button
                key={tone.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ type: "tone", tone: tone.value })}
                className="group rounded-lg text-center font-sans text-[11px] leading-tight text-muted-foreground focus-visible:outline-none"
              >
                <span
                  className={cn(
                    "mb-1 block h-10 rounded-lg ring-1 ring-inset ring-black/10 transition-shadow group-focus-visible:shadow-[0_0_0_4px_hsl(var(--ring)/0.3)]",
                    active && "shadow-[0_0_0_2px_hsl(var(--card)),0_0_0_4px_hsl(var(--ring))]"
                  )}
                  style={{
                    backgroundColor: toneColors(palette, tone.value)[0],
                    backgroundImage: toneImage(palette, tone.value),
                  }}
                />
                <span className={cn(active && "font-medium text-foreground")}>{tone.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {value.type === "color" && (
        <ColorInput
          label="لون الخلفية"
          value={value.color}
          onChange={(color) => onChange({ ...value, color })}
        />
      )}
      {value.type === "gradient" && (
        <GradientEditor
          value={value.gradient}
          onChange={(gradient) => onChange({ ...value, gradient })}
        />
      )}

      {value.type !== "tone" &&
        (value.text ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-sans text-xs text-muted-foreground">لون النص</span>
              <Button
                variant="link"
                size="sm"
                className="h-7 px-0"
                onClick={() => onChange({ ...value, text: null })}
              >
                اختيار تلقائي
              </Button>
            </div>
            <ColorInput
              label="لون النص"
              value={value.text}
              onChange={(text) => onChange({ ...value, text })}
            />
          </div>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() =>
              onChange({
                ...value,
                text: readableOn(value.type === "color" ? [value.color] : value.gradient.stops),
              })
            }
          >
            لون النص تلقائي. اختر لونًا محددًا
          </Button>
        ))}

      {warning && (
        <p
          role="status"
          className="flex gap-2 rounded-lg bg-amber-50 p-2.5 font-sans text-xs leading-relaxed text-amber-900"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {warning}
        </p>
      )}
    </div>
  );
}
