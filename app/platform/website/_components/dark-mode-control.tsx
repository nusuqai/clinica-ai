"use client";

import { Moon } from "lucide-react";
import { useId } from "react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { MediaControl } from "./media-control";
import { useStudio } from "./studio-provider";

/**
 * Whether visitors get dark mode, and the logo it shows (theme.brand.logoDark,
 * also on the identity screen). Shown while the editor looks at dark mode, so
 * it can be prepared before it is switched on.
 */
export function DarkModeControl({ bar = false }: { bar?: boolean }) {
  const { theme, setDarkMode, setBrand } = useStudio();
  const id = useId();
  const dark = theme.darkMode;
  return (
    <div
      className={cn(
        "flex gap-3 font-sans",
        bar
          ? "flex-wrap items-center gap-x-6 border-b border-border bg-card px-3 py-2"
          : "flex-col rounded-lg border border-border bg-muted/40 p-3"
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <Moon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <label htmlFor={`${id}-on`} className="text-sm font-medium text-foreground">
            الوضع الداكن للزوار
          </label>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {dark.enabled
              ? "يتبع إعداد جهاز الزائر، ومعه زر للتبديل في رأس الصفحة."
              : "الزوار يرون الموقع فاتحًا فقط. جهّز ألوان الداكن ثم فعّله."}
          </p>
        </div>
        <Switch
          id={`${id}-on`}
          checked={dark.enabled}
          onCheckedChange={(enabled) => setDarkMode({ ...dark, enabled })}
        />
      </div>
      <div className={cn("min-w-0", bar ? "w-72 max-w-full sm:ms-auto" : "")}>
        <MediaControl
          kind="image"
          label="شعار للخلفيات الداكنة"
          value={theme.brand.logoDark}
          onChange={(logoDark) => setBrand({ ...theme.brand, logoDark })}
        />
        {!bar && (
          <p className="mt-1 text-xs text-muted-foreground">اتركه فارغًا ليظهر الشعار المعتاد.</p>
        )}
      </div>
    </div>
  );
}
