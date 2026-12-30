"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setClinicUnitPricesAction } from "@/server/actions/platformCredits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  clinicId: string;
  reply: number;
  staffReply: number;
  campaign: number;
}

const FIELDS = [
  { key: "reply", label: "رد المساعد على المريض" },
  { key: "staffReply", label: "رد مساعد الفريق" },
  { key: "campaign", label: "رسالة حملة" },
] as const;

/**
 * This clinic's unit prices: what each billed action costs it. Absolute — 0.5
 * means each one takes half a unit off the balance.
 */
export default function UnitPricesForm({ clinicId, reply, staffReply, campaign }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [values, setValues] = useState({
    reply: String(reply),
    staffReply: String(staffReply),
    campaign: String(campaign),
  });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setMsg(null);
      const res = await setClinicUnitPricesAction({ clinicId, ...values });
      if (res.ok) {
        setMsg({ ok: true, text: "تم حفظ الأسعار." });
        router.refresh();
      } else {
        setMsg({ ok: false, text: res.message });
      }
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {FIELDS.map((f) => (
          <div key={f.key} className="space-y-1.5">
            <Label htmlFor={`price-${f.key}`} className="text-xs text-muted-foreground">
              {f.label}
            </Label>
            <Input
              id={`price-${f.key}`}
              dir="ltr"
              inputMode="decimal"
              value={values[f.key]}
              onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
            />
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          حفظ الأسعار
        </Button>
        {msg && (
          <p className={`text-xs ${msg.ok ? "text-emerald-600" : "text-red-600"}`}>{msg.text}</p>
        )}
      </div>
    </form>
  );
}
