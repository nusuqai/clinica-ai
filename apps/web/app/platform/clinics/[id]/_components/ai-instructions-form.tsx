"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { updateClinicAiProfileAction } from "@/server/actions/clinics";
import {
  clinicAiProfileSchema,
  type ClinicAiProfileValues,
} from "@clinica/core/lib/validations/platform";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";

const FIELDS: {
  name: keyof ClinicAiProfileValues;
  label: string;
  hint: string;
  placeholder: string;
}[] = [
  {
    name: "about",
    label: "معلومات عن العيادة",
    hint: "ما يجب أن يعرفه المساعد عن العيادة غير الوصف العام: طبيعة العيادة، المرضى المستهدفون، ما يميّزها.",
    placeholder: "مثال: مركز متخصص في الليزر والتجميل، أغلب المرضى سيدات من ٢٠ إلى ٤٥ سنة…",
  },
  {
    name: "rules",
    label: "قواعد يجب اتباعها",
    hint: "ما يجب على المساعد فعله دائماً في هذه العيادة.",
    placeholder: "مثال: اذكر السعر بعد الخصم أولاً ثم السعر الأصلي مشطوباً…",
  },
  {
    name: "restrictions",
    label: "ممنوعات",
    hint: "ما يجب ألا يفعله أو يقوله المساعد أبداً.",
    placeholder: "مثال: لا تستخدم عبارة «حجز يوم فقط»، لا تقترح أدوية…",
  },
  {
    name: "workflow",
    label: "طريقة سير المحادثة والحجز",
    hint: "كيف تسير المحادثة أو الحجز خطوة بخطوة في هذه العيادة.",
    placeholder:
      "مثال: اسأل عن اليوم فقط ولا تعرض أوقاتاً، وبعد الحجز أخبر المريض أن خدمة العملاء ستتواصل لتحديد الساعة…",
  },
  {
    name: "specialCases",
    label: "حالات خاصة",
    hint: "مواقف محددة وكيفية التعامل مع كل منها (إذا حدث كذا ← افعل كذا).",
    placeholder: "مثال: إذا كان الرقم من خارج مصر ← اسأل إن كان على تواصل مع الدكتور…",
  },
];

/**
 * The clinic's own instructions for its AI assistant. Free text, all optional;
 * injected into the system prompt after the platform's general rules and shared
 * by every AI employee of the clinic (the persona stays per employee).
 */
export default function AiInstructionsForm({
  clinicId,
  initial,
}: {
  clinicId: string;
  initial: ClinicAiProfileValues;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<ClinicAiProfileValues>({
    resolver: zodResolver(clinicAiProfileSchema),
    defaultValues: initial,
  });

  const save = form.handleSubmit((values) =>
    start(async () => {
      setError(null);
      const res = await updateClinicAiProfileAction(clinicId, values);
      if ("error" in res && res.error) {
        setError(res.error);
        return;
      }
      form.reset(values);
      toast.success("تم حفظ تعليمات المساعد");
      router.refresh();
    })
  );

  return (
    <form onSubmit={save} noValidate className="space-y-5">
      {FIELDS.map((f) => (
        <FormField
          key={f.name}
          control={form.control}
          type="textarea"
          name={f.name}
          label={f.label}
          hint={f.hint}
          placeholder={f.placeholder}
          rows={6}
        />
      ))}
      <div className="flex items-center gap-3">
        <Button type="submit" loading={pending} disabled={!form.formState.isDirty}>
          حفظ التعليمات
        </Button>
        {error && <span className="text-sm text-destructive">{error}</span>}
      </div>
    </form>
  );
}
