"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Pencil, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { setAppointmentItemPriceAction } from "@/server/actions/admin";
import { setAppointmentItemPriceAsDoctorAction } from "@/server/actions/doctor";
import { formatFee } from "@clinica/core/lib/currency";
import { decidedAtVisitText, priceRangeText } from "@clinica/core/lib/catalog";

/**
 * The price of a «يُحدَّد بعد الخدمة» line on the appointment page: shown as
 * text, with a pencil to set / change it. Open visit → the expected price;
 * completed visit → the final price. The service's range is a guide only.
 */
export default function ItemPriceEditor({
  appointmentId,
  itemId,
  price,
  priceMin,
  priceMax,
  role,
}: {
  appointmentId: string;
  itemId: string;
  /** Current price (final for a completed visit), null = not set yet. */
  price: number | null;
  priceMin: number | null;
  priceMax: number | null;
  role: "ADMIN" | "DOCTOR";
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(price != null ? String(price) : "");
  const [isPending, startTransition] = useTransition();

  const range = priceRangeText(priceMin, priceMax);
  const n = value.trim() === "" ? null : Number(value);
  const valid = n != null && Number.isFinite(n) && n >= 0;
  const outside =
    valid && ((priceMin != null && n! < priceMin) || (priceMax != null && n! > priceMax));

  function save() {
    if (!valid) return;
    startTransition(async () => {
      const res =
        role === "DOCTOR"
          ? await setAppointmentItemPriceAsDoctorAction(appointmentId, itemId, n!)
          : await setAppointmentItemPriceAction(appointmentId, itemId, n!);
      if ("error" in res && res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("تم حفظ السعر");
      setEditing(false);
      router.refresh();
    });
  }

  if (!editing)
    return (
      <span className="inline-flex items-center gap-1">
        {price != null ? formatFee(price) : decidedAtVisitText(priceMin, priceMax)}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label="تعديل السعر"
          onClick={() => {
            setValue(price != null ? String(price) : "");
            setEditing(true);
          }}
        >
          <Pencil className="size-3.5" />
        </Button>
      </span>
    );

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <span className="inline-flex items-center gap-1">
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") setEditing(false);
          }}
          placeholder="السعر"
          className="h-8 w-32"
          autoFocus
        />
        <Button
          type="button"
          size="icon"
          className="size-8"
          aria-label="حفظ"
          disabled={!valid}
          loading={isPending}
          onClick={save}
        >
          <Check className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="إلغاء"
          onClick={() => setEditing(false)}
        >
          <X className="size-4" />
        </Button>
      </span>
      {range && (
        <span className="text-xs text-muted-foreground">السعر التقريبي المعلن: {range}</span>
      )}
      {outside && <span className="text-xs text-amber-700">السعر خارج النطاق التقريبي المعلن</span>}
    </span>
  );
}
