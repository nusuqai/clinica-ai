"use client";

import { Plus, Trash2 } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { gradientCss, mix } from "@/lib/website/colors";
import type { Gradient } from "@/lib/website/types";
import { ColorInput } from "./color-input";
import { NumberControl } from "./number-control";

/** Two or three colours and a direction. */
export function GradientEditor({
  value,
  onChange,
}: {
  value: Gradient;
  onChange: (gradient: Gradient) => void;
}) {
  const angleId = useId();
  const { stops } = value;
  const setStop = (i: number, color: string) =>
    onChange({ ...value, stops: stops.map((s, n) => (n === i ? color : s)) });

  return (
    <div className="space-y-3">
      <div
        className="h-16 rounded-xl ring-1 ring-inset ring-black/10"
        style={{ backgroundImage: gradientCss(value) }}
      />
      <ToggleGroup
        type="single"
        aria-label="نوع التدرج"
        value={value.type}
        onValueChange={(type) => type && onChange({ ...value, type: type as Gradient["type"] })}
        className="grid grid-cols-2 gap-0.5 rounded-lg bg-muted p-0.5"
      >
        <ToggleGroupItem
          value="linear"
          className="data-[state=on]:bg-card data-[state=on]:text-foreground"
        >
          خطي
        </ToggleGroupItem>
        <ToggleGroupItem
          value="radial"
          className="data-[state=on]:bg-card data-[state=on]:text-foreground"
        >
          دائري
        </ToggleGroupItem>
      </ToggleGroup>
      {stops.map((stop, i) => (
        <div key={i} className="flex items-center gap-1">
          <div className="min-w-0 flex-1">
            <ColorInput
              label={`لون التدرج ${i + 1}`}
              value={stop}
              onChange={(c) => setStop(i, c)}
            />
          </div>
          {stops.length > 2 && (
            <Button
              variant="ghost-destructive"
              size="icon"
              aria-label={`حذف لون التدرج ${i + 1}`}
              onClick={() => onChange({ ...value, stops: stops.filter((_, n) => n !== i) })}
            >
              <Trash2 />
            </Button>
          )}
        </div>
      ))}
      {stops.length < 3 && (
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() =>
            onChange({ ...value, stops: [stops[0], mix(stops[0], stops[1], 0.5), stops[1]] })
          }
        >
          <Plus />
          إضافة لون في المنتصف
        </Button>
      )}
      {value.type === "linear" && (
        <div>
          <label htmlFor={angleId} className="font-sans text-xs text-muted-foreground">
            الاتجاه
          </label>
          <NumberControl
            id={angleId}
            label="اتجاه التدرج"
            value={value.angle}
            onChange={(angle) => onChange({ ...value, angle })}
            min={0}
            max={360}
            unit="°"
          />
        </div>
      )}
    </div>
  );
}
