"use client";

import { Monitor, Moon, Smartphone, Sun, Tablet } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Hint } from "@/components/ui/tooltip";
import { FONT_PAIRS } from "@/lib/website/typography";
import type { Locale, MotionLevel, Scheme } from "@/lib/website/types";
import { useStudio, type Device } from "./studio-provider";

const DEVICES = [
  { value: "desktop", label: "كمبيوتر", icon: Monitor },
  { value: "tablet", label: "تابلت", icon: Tablet },
  { value: "phone", label: "هاتف", icon: Smartphone },
];

const SCHEMES = [
  { value: "light", label: "الوضع الفاتح", icon: Sun },
  { value: "dark", label: "الوضع الداكن", icon: Moon },
];

const MOTIONS: { value: MotionLevel; label: string }[] = [
  { value: "none", label: "بدون حركة" },
  { value: "subtle", label: "حركة خفيفة" },
  { value: "rich", label: "حركة غنية" },
];

const ITEM =
  "h-9 min-w-9 px-2.5 data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm";
const GROUP = "gap-0.5 rounded-lg bg-muted p-0.5";

/** How the preview is looked at. None of this belongs to the component itself. */
export function PreviewToolbar() {
  const s = useStudio();
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2">
      <ToggleGroup
        type="single"
        aria-label="مقاس الشاشة"
        value={s.device}
        onValueChange={(v) => v && s.setDevice(v as Device)}
        className={GROUP}
      >
        {DEVICES.map(({ value, label, icon: Icon }) => (
          <Hint key={value} label={label} side="bottom">
            <span>
              <ToggleGroupItem value={value} aria-label={label} className={ITEM}>
                <Icon className="size-4" />
              </ToggleGroupItem>
            </span>
          </Hint>
        ))}
      </ToggleGroup>
      <ToggleGroup
        type="single"
        aria-label="لغة المعاينة"
        value={s.locale}
        onValueChange={(v) => v && s.setLocale(v as Locale)}
        className={GROUP}
      >
        <ToggleGroupItem value="ar" className={ITEM}>
          عربي
        </ToggleGroupItem>
        <ToggleGroupItem value="en" className={ITEM}>
          EN
        </ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup
        type="single"
        aria-label="وضع الألوان"
        value={s.scheme}
        onValueChange={(v) => v && s.setScheme(v as Scheme)}
        className={GROUP}
      >
        {SCHEMES.map(({ value, label, icon: Icon }) => (
          <Hint key={value} label={label} side="bottom">
            <span>
              <ToggleGroupItem value={value} aria-label={label} className={ITEM}>
                <Icon className="size-4" />
              </ToggleGroupItem>
            </span>
          </Hint>
        ))}
      </ToggleGroup>

      <div className="flex flex-wrap gap-2 sm:ms-auto">
        <Select dir="rtl" value={s.theme.palette.id} onValueChange={s.selectPalette}>
          <SelectTrigger aria-label="لوحة الألوان" className="h-10 w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {s.palettes.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                <span className="flex items-center gap-2">
                  <span className="flex h-4 shrink-0 overflow-hidden rounded ring-1 ring-black/10">
                    <span className="w-2.5" style={{ backgroundColor: p.primary }} />
                    <span className="w-2.5" style={{ backgroundColor: p.accent }} />
                  </span>
                  {p.name.ar}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          dir="rtl"
          value={s.theme.type.pairId}
          onValueChange={(pairId) => s.setType({ ...s.theme.type, pairId })}
        >
          <SelectTrigger aria-label="الخطوط" className="h-10 w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FONT_PAIRS.map((f) => (
              <SelectItem key={f.id} value={f.id} style={{ fontFamily: `"${f.heading}"` }}>
                {f.name.ar}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          dir="rtl"
          value={s.theme.motion}
          onValueChange={(v) => s.setMotion(v as MotionLevel)}
        >
          <SelectTrigger aria-label="مستوى الحركة" className="h-10 w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MOTIONS.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
