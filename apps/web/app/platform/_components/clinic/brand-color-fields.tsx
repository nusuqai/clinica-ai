"use client";

import type { Control, FieldValues, Path } from "react-hook-form";
import { FormField } from "@/components/ui/form-field";
import { brandCssVars } from "@clinica/core/lib/brand-colors";

/**
 * The clinic site's two theme colours, with a preview strip. The logo field
 * fills them in from the uploaded logo (its `onColors`); they stay editable.
 */
export function BrandColorFields<
  T extends FieldValues & { primaryColor: string; accentColor: string },
>({
  control,
  primary,
  accent,
}: {
  control: Control<T>;
  /** The current values, for the preview. */
  primary: string;
  accent: string;
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField
          control={control}
          name={"primaryColor" as Path<T>}
          label="اللون الأساسي"
          placeholder="#0B1F3A"
          dir="ltr"
        />
        <FormField
          control={control}
          name={"accentColor" as Path<T>}
          label="لون التمييز"
          placeholder="#00C2CB"
          dir="ltr"
        />
      </div>
      <BrandPreview primary={primary} accent={accent} />
    </div>
  );
}

/**
 * How the clinic site will look with these colours — after the same contrast
 * adjustments the site applies (a light primary is darkened for white text).
 * The colours are the clinic's own, so they're applied inline, not as tokens.
 */
function BrandPreview({ primary, accent }: { primary: string; accent: string }) {
  const vars = brandCssVars(primary, accent);
  if (!vars) return null;
  return (
    <div
      className="flex items-center gap-3 rounded-lg px-3 py-2 text-xs text-white"
      style={{ backgroundColor: `rgb(${vars.primary})` }}
    >
      <span className="font-medium">معاينة ألوان الموقع</span>
      <span
        className="rounded-md px-2 py-0.5 font-semibold text-white"
        style={{ backgroundColor: `rgb(${vars.accent})` }}
      >
        احجز موعدك
      </span>
      <span style={{ color: `rgb(${vars.accent})` }}>نص مميز</span>
    </div>
  );
}
