"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import Modal from "@/components/admin/modal";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { FormField } from "@/components/ui/form-field";
import { createPatientAction } from "@/server/actions/admin";
import { toFormData } from "@clinica/core/lib/form-data";
import { PHONE_EXAMPLE } from "@clinica/core/lib/phone";
import { newPatientSchema, type NewPatientInput } from "@clinica/core/lib/validations/admin";

const EMPTY: NewPatientInput = { fullName: "", phone: "", email: "" };

/** The team adds a patient by hand (phone call / walk-in). */
export default function AddPatientModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [existingId, setExistingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const form = useForm({
    resolver: zodResolver(newPatientSchema),
    defaultValues: EMPTY,
    mode: "onTouched",
  });

  const handleSubmit = form.handleSubmit((values) => {
    setError(null);
    setExistingId(null);
    startTransition(async () => {
      const res = await createPatientAction(toFormData(values));
      if ("error" in res && res.error) {
        setError(res.error);
        setExistingId(res.existingPatientId ?? null);
        return;
      }
      if (!("patientId" in res)) return;
      setOpen(false);
      form.reset(EMPTY);
      const note = res.emailError
        ? "emailError"
        : res.invited
          ? "invited"
          : res.linked
            ? "linked"
            : "created";
      router.push(`/admin/patients/${res.patientId}?added=${note}`);
    });
  });

  return (
    <>
      <Button
        onClick={() => {
          setError(null);
          setExistingId(null);
          setOpen(true);
        }}
      >
        <UserPlus />
        إضافة مريض
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title="إضافة مريض جديد">
        {error && (
          <Alert variant="destructive" className="mb-4 border-red-100 text-red-600">
            {error}
            {existingId && (
              <>
                {" — "}
                <Link href={`/admin/patients/${existingId}`} className="font-semibold underline">
                  فتح ملف المريض
                </Link>
              </>
            )}
          </Alert>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField control={form.control} name="fullName" label="الاسم الكامل" required />
          <FormField
            control={form.control}
            type="tel"
            name="phone"
            label="رقم الهاتف"
            required
            inputMode="numeric"
            placeholder={PHONE_EXAMPLE}
            controlClassName="text-start"
            hint="بادئة الدولة ثم الرقم — نفس رقم واتساب المريض."
          />
          <FormField
            control={form.control}
            type="email"
            name="email"
            label="البريد الإلكتروني (اختياري)"
            placeholder="name@example.com"
            controlClassName="text-start"
            hint="عند إدخاله يصل المريضَ رابطٌ لتعيين كلمة المرور فيدخل إلى الموقع. بدونه يتعامل المريض عبر واتساب، ويمكن إضافته لاحقاً من «تعديل»."
          />
          <Button type="submit" loading={isPending} className="w-full font-semibold">
            حفظ المريض
          </Button>
        </form>
      </Modal>
    </>
  );
}
