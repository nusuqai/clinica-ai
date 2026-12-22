"use client";

import { EyeOff, Monitor, Smartphone, Tablet } from "lucide-react";
import { onScreen, withScreenEdit, type SiteComponent } from "@/components/website/define";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  SCREENS,
  designSource,
  isShownOn,
  type Screen,
  type SmallScreen,
} from "@/lib/website/screens";
import type { SiteSection } from "@/lib/website/types";
import { useStudio } from "./studio-provider";

const SIZES: Record<Screen, { label: string; on: string; icon: typeof Monitor }> = {
  desktop: { label: "كمبيوتر", on: "الكمبيوتر", icon: Monitor },
  tablet: { label: "تابلت", on: "التابلت", icon: Tablet },
  phone: { label: "هاتف", on: "الهاتف", icon: Smartphone },
};

/**
 * Which screen size the options below are for, whether the section shows on
 * it, and whether that size has a design of its own. Bound to the preview's
 * size, so what is being changed is what is on screen.
 */
export function ScreenControl({
  component,
  section,
  onChange,
}: {
  component: SiteComponent;
  section: SiteSection;
  onChange: (section: SiteSection) => void;
}) {
  const { device, setDevice } = useStudio();
  const shown = isShownOn(section, device);
  const hiddenOn = section.hideOn ?? [];
  // The last size it shows on cannot be switched off here: that is hiding the section.
  const last = shown && hiddenOn.length === SCREENS.length - 1;
  const source = designSource(section, device);
  const own = device !== "desktop" && source === device;
  // What this size follows when it has no design of its own.
  const parent: Screen = device === "phone" && section.screens?.tablet ? "tablet" : "desktop";

  const setShown = (on: boolean) => {
    const next = on ? hiddenOn.filter((s) => s !== device) : [...hiddenOn, device];
    onChange({ ...section, hideOn: next.length ? next : undefined });
  };

  const setOwn = (small: SmallScreen, makeOwn: boolean) => {
    const screens = { ...section.screens };
    if (makeOwn) {
      // Starts from what this size shows now, then changes apart from the others.
      const now = onScreen(component, section, small);
      const kept = withScreenEdit(component, section, small, now);
      screens[small] = kept.screens?.[small] ?? { variant: now.variant!, config: {} };
    } else delete screens[small];
    onChange({ ...section, screens: Object.keys(screens).length ? screens : undefined });
  };

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-3">
      <ToggleGroup
        type="single"
        variant="outline"
        value={device}
        onValueChange={(d) => d && setDevice(d as Screen)}
        aria-label="مقاس الشاشة الذي تعدّله"
        className="grid w-full grid-cols-3"
      >
        {SCREENS.map((s) => {
          const Icon = SIZES[s].icon;
          const hidden = !isShownOn(section, s);
          const special = s !== "desktop" && !!section.screens?.[s];
          return (
            <ToggleGroupItem
              key={s}
              value={s}
              className="relative gap-1.5 bg-card font-sans text-xs"
              aria-label={`${SIZES[s].label}${hidden ? "، مخفي" : ""}${special ? "، تصميم خاص" : ""}`}
            >
              {hidden ? (
                <EyeOff className="size-3.5 text-muted-foreground" />
              ) : (
                <Icon className="size-3.5" />
              )}
              <span className={hidden ? "text-muted-foreground line-through" : undefined}>
                {SIZES[s].label}
              </span>
              {special && (
                <span
                  aria-hidden
                  className="absolute end-1.5 top-1.5 size-1.5 rounded-full bg-primary"
                />
              )}
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>

      <label className="flex min-h-9 items-center justify-between gap-3 font-sans text-sm text-foreground">
        <span>يظهر على {SIZES[device].on}</span>
        <Switch checked={shown} disabled={last} onCheckedChange={setShown} />
      </label>
      {last && (
        <p className="font-sans text-xs leading-relaxed text-muted-foreground">
          هذا آخر مقاس يظهر عليه القسم. لإخفائه من كل المقاسات استخدم «إخفاء» في قائمة الأقسام.
        </p>
      )}

      {device !== "desktop" && (
        <div className="space-y-2">
          <ToggleGroup
            type="single"
            variant="outline"
            value={own ? "own" : "follow"}
            onValueChange={(v) => v && setOwn(device, v === "own")}
            aria-label={`تصميم القسم على ${SIZES[device].on}`}
            className="grid w-full grid-cols-2"
          >
            <ToggleGroupItem value="follow" className="bg-card font-sans text-xs">
              مثل {SIZES[parent].on}
            </ToggleGroupItem>
            <ToggleGroupItem value="own" className="bg-card font-sans text-xs">
              تصميم خاص بـ{SIZES[device].on}
            </ToggleGroupItem>
          </ToggleGroup>
          <p className="font-sans text-xs leading-relaxed text-muted-foreground">
            {own
              ? `الشكل والتخطيط هنا لـ${SIZES[device].on} فقط. النصوص والصور والبيانات واحدة على كل المقاسات.`
              : `يتبع ${SIZES[parent].on}. أي تغيير في الشكل أو التخطيط هنا ينشئ تصميمًا خاصًا بـ${SIZES[device].on}.`}
          </p>
        </div>
      )}
    </div>
  );
}
