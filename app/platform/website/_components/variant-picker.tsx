"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { SiteComponent } from "@/components/website/define";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/**
 * The one place to change a component's shape. The arrows flip through the
 * shapes, to compare them in the preview without opening the list each time.
 */
export function VariantPicker({
  component,
  value,
  onChange,
}: {
  component: SiteComponent;
  value: string;
  onChange: (id: string) => void;
}) {
  // A retired shape stays in the list only where it is already chosen.
  const variants = component.variants.filter((v) => !v.retired || v.id === value);
  if (variants.length < 2) return null;
  const at = variants.findIndex((v) => v.id === value);
  const step = (by: number) => onChange(variants[(at + by + variants.length) % variants.length].id);
  const designs = [...new Set(variants.map((v) => v.design))];

  return (
    <div className="space-y-1.5">
      <p className="flex justify-between font-sans text-sm font-medium text-foreground">
        الشكل
        <span className="text-xs font-normal tabular-nums text-muted-foreground">
          {at + 1} من {variants.length}
        </span>
      </p>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="icon" aria-label="الشكل السابق" onClick={() => step(-1)}>
          <ChevronRight />
        </Button>
        <Select dir="rtl" value={value} onValueChange={onChange}>
          <SelectTrigger aria-label="الشكل" className="min-w-0 flex-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {designs.length === 1
              ? variants.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.name}
                  </SelectItem>
                ))
              : designs.map((design) => {
                  const own = variants.filter((v) => v.design === design);
                  return (
                    <SelectGroup key={design.id}>
                      {own.length > 1 && <SelectLabel>{design.name}</SelectLabel>}
                      {own.map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  );
                })}
          </SelectContent>
        </Select>
        <Button variant="outline" size="icon" aria-label="الشكل التالي" onClick={() => step(1)}>
          <ChevronLeft />
        </Button>
      </div>
    </div>
  );
}
