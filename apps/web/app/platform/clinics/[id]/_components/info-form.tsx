"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { setClinicKindAction, updateClinic } from "@/server/actions/clinics";
import { toFormData } from "@clinica/core/lib/form-data";
import {
  updateClinicSchema,
  type UpdateClinicValues,
} from "@clinica/core/lib/validations/platform";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { LogoUploadField } from "@/app/platform/_components/clinic/logo-upload-field";
import { KindPicker, type ClinicKindValue } from "@/app/platform/_components/clinic/kind-picker";
import { BrandColorFields } from "@/app/platform/_components/clinic/brand-color-fields";

/**
 * The clinic's basics: name, description, logo and site colours (picked from the
 * logo on upload, still editable) — and its kind, saved on its own.
 */
export default function InfoForm({
  clinic,
}: {
  clinic: {
    id: string;
    name: string;
    description: string | null;
    logoUrl: string | null;
    primaryColor: string | null;
    accentColor: string | null;
    kind: ClinicKindValue;
  };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [kindPending, startKind] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [kindNotice, setKindNotice] = useState(false);

  const form = useForm<UpdateClinicValues>({
    resolver: zodResolver(updateClinicSchema),
    defaultValues: {
      name: clinic.name,
      description: clinic.description ?? "",
      logoUrl: clinic.logoUrl ?? "",
      primaryColor: clinic.primaryColor ?? "",
      accentColor: clinic.accentColor ?? "",
    },
    mode: "onTouched",
  });

  const save = form.handleSubmit((values) =>
    start(async () => {
      setError(null);
      const res = await updateClinic(clinic.id, toFormData(values));
      if ("error" in res && res.error) {
        setError(res.error);
        return;
      }
      form.reset(values);
      toast.success("تم حفظ بيانات العيادة");
      router.refresh();
    })
  );

  const changeKind = (kind: ClinicKindValue) =>
    startKind(async () => {
      setKindNotice(false);
      const res = await setClinicKindAction(clinic.id, kind);
      if ("error" in res && res.error) {
        toast.error(res.error);
        return;
      }
      setKindNotice(true);
      router.refresh();
    });

  return (
    <div className="space-y-6">
      <form onSubmit={save} noValidate className="space-y-4">
        <FormField control={form.control} name="name" label="اسم العيادة" required />
        <FormField
          control={form.control}
          type="textarea"
          name="description"
          label="وصف العيادة"
          hint="يظهر في موقع العيادة ويقرؤه المساعد الذكي."
          rows={4}
        />
        <LogoUploadField
          value={form.watch("logoUrl")}
          onChange={(url) => form.setValue("logoUrl", url, { shouldDirty: true })}
          onColors={(c) => {
            form.setValue("primaryColor", c.primary, { shouldDirty: true, shouldValidate: true });
            form.setValue("accentColor", c.accent, { shouldDirty: true, shouldValidate: true });
          }}
          clinicId={clinic.id}
          name={clinic.name}
          disabled={pending}
        />
        <BrandColorFields
          control={form.control}
          primary={form.watch("primaryColor")}
          accent={form.watch("accentColor")}
        />
        <div className="flex items-center gap-3">
          <Button type="submit" loading={pending} disabled={!form.formState.isDirty}>
            حفظ التغييرات
          </Button>
          {error && <span className="text-sm text-red-600">{error}</span>}
        </div>
      </form>

      <div className="space-y-2 border-t border-border pt-6">
        <p className="font-sans text-sm font-semibold text-foreground">نوع العيادة</p>
        <KindPicker value={clinic.kind} onChange={changeKind} disabled={kindPending} />
        {kindNotice && (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 font-sans text-xs text-amber-700">
            تم تغيير نوع العيادة. راجع وصف العيادة ومستندات المعرفة وقوالب واتساب، فقد تذكر صيغة
            النوع السابق.
          </p>
        )}
      </div>
    </div>
  );
}
