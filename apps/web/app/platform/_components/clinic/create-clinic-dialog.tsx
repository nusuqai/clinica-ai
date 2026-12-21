"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { createClinic } from "@/server/actions/clinics";
import { toFormData } from "@clinica/core/lib/form-data";
import {
  createClinicSchema,
  type CreateClinicValues,
} from "@clinica/core/lib/validations/platform";
import Modal from "@/components/admin/modal";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { LogoUploadField } from "./logo-upload-field";
import { KindPicker } from "./kind-picker";
import { BrandColorFields } from "./brand-color-fields";

export const EMPTY_CLINIC: CreateClinicValues = {
  name: "",
  slug: "",
  logoUrl: "",
  primaryColor: "",
  accentColor: "",
  adminName: "",
  adminEmail: "",
  adminPhone: "",
  kind: "CENTER",
};

/**
 * Create a clinic and its owner account. With `requestId` it approves a
 * pending clinic request instead: the form opens pre-filled from the request,
 * so the reviewer can correct it before the clinic exists.
 *
 * On success it opens the new clinic's page — the next job (WhatsApp, units,
 * agents) is always done there.
 */
export function CreateClinicDialog({
  open,
  onOpenChange,
  initial = EMPTY_CLINIC,
  requestId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: CreateClinicValues;
  requestId?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<CreateClinicValues>({
    resolver: zodResolver(createClinicSchema),
    defaultValues: initial,
    mode: "onTouched",
  });
  const { control } = form;

  // Each opening starts from the given values (a different request, or a blank form).
  useEffect(() => {
    if (open) {
      form.reset(initial);
      setError(null);
    }
  }, [open]);

  const submit = form.handleSubmit((values) =>
    start(async () => {
      setError(null);
      const fd = toFormData(values);
      if (requestId) fd.set("requestId", requestId);
      const res = await createClinic(fd);
      if (!res || ("error" in res && res.error)) {
        setError((res && "error" in res && res.error) || "تعذّر إنشاء العيادة.");
        return;
      }
      if ("success" in res && res.success) {
        toast.success(requestId ? "تمت الموافقة وإنشاء العيادة" : "تم إنشاء العيادة");
        if (!res.emailSent) toast.warning("تعذّر إرسال دعوة مدير العيادة — أرسلها يدوياً.");
        if (!res.domainReady) toast.warning("لم يُفعَّل نطاق العيادة بعد — راجع سجل الخادم.");
        onOpenChange(false);
        router.push(`/platform/clinics/${res.clinicId}`);
      }
    })
  );

  return (
    <Modal
      open={open}
      onClose={() => !pending && onOpenChange(false)}
      title={requestId ? "الموافقة على طلب عيادة" : "عيادة جديدة"}
      description={
        requestId
          ? "راجع بيانات الطلب وعدّلها إن لزم — تُنشأ العيادة بهذه البيانات."
          : "يُنشأ حساب لمالك العيادة (أو يُستخدم حسابه الحالي) وتصله دعوة لتعيين كلمة المرور."
      }
      width="max-w-xl"
    >
      <form onSubmit={submit} noValidate className="space-y-6">
        <section className="space-y-3">
          <h3 className="font-sans text-xs font-semibold text-muted-foreground">العيادة</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField control={control} name="name" label="اسم العيادة" required />
            <FormField
              control={control}
              name="slug"
              label="المعرّف (النطاق الفرعي)"
              placeholder="مثال: inshape"
              hint="اتركه فارغاً ليُشتق من الاسم."
              dir="ltr"
            />
          </div>
          <KindPicker value={form.watch("kind")} onChange={(k) => form.setValue("kind", k)} />
          <LogoUploadField
            value={form.watch("logoUrl")}
            onChange={(url) => form.setValue("logoUrl", url, { shouldDirty: true })}
            onColors={(c) => {
              form.setValue("primaryColor", c.primary, { shouldDirty: true, shouldValidate: true });
              form.setValue("accentColor", c.accent, { shouldDirty: true, shouldValidate: true });
            }}
            name={form.watch("name")}
            disabled={pending}
          />
          <BrandColorFields
            control={control}
            primary={form.watch("primaryColor")}
            accent={form.watch("accentColor")}
          />
        </section>

        <section className="space-y-3 border-t border-border pt-5">
          <h3 className="font-sans text-xs font-semibold text-muted-foreground">مالك العيادة</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField control={control} name="adminName" label="الاسم" required />
            <FormField
              control={control}
              type="email"
              name="adminEmail"
              label="البريد الإلكتروني"
              dir="ltr"
              required
            />
            <FormField
              control={control}
              type="tel"
              name="adminPhone"
              label="الهاتف (اختياري)"
              dir="ltr"
            />
          </div>
        </section>

        <div className="flex items-center justify-end gap-2 border-t border-border pt-5">
          {error && <p className="me-auto text-sm text-red-600">{error}</p>}
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            إلغاء
          </Button>
          <Button type="submit" loading={pending}>
            {requestId ? "موافقة وإنشاء" : "إنشاء العيادة"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
