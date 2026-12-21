"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { createClinicAdminAction } from "@/server/actions/clinics";
import {
  createClinicAdminSchema,
  type CreateClinicAdminValues,
} from "@clinica/core/lib/validations/platform";
import Modal from "@/components/admin/modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";

export interface ClinicAdmin {
  id: string;
  fullName: string;
  email: string;
  hasSignedIn: boolean;
}

const EMPTY: CreateClinicAdminValues = { fullName: "", email: "", password: "" };

/**
 * Who manages this clinic, and the way to add another manager directly: an
 * email and a password typed here, live at once, with no email sent.
 */
export default function ClinicAdmins({
  clinicId,
  admins,
}: {
  clinicId: string;
  admins: ClinicAdmin[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-4">
      {admins.length === 0 ? (
        <p className="font-sans text-sm text-muted-foreground">لا يوجد مدير لهذه العيادة بعد.</p>
      ) : (
        <ul className="divide-y divide-border/60">
          {admins.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0 font-sans">
                <p className="truncate text-sm font-medium text-foreground">{a.fullName || "—"}</p>
                <p className="truncate text-start text-xs text-muted-foreground" dir="ltr">
                  {a.email || "—"}
                </p>
              </div>
              {!a.hasSignedIn && <Badge variant="warning">لم يسجّل الدخول بعد</Badge>}
            </li>
          ))}
        </ul>
      )}

      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <UserPlus />
        إضافة مدير بكلمة مرور
      </Button>

      <AddAdminDialog clinicId={clinicId} open={open} onOpenChange={setOpen} />
    </div>
  );
}

function AddAdminDialog({
  clinicId,
  open,
  onOpenChange,
}: {
  clinicId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<CreateClinicAdminValues>({
    resolver: zodResolver(createClinicAdminSchema),
    defaultValues: EMPTY,
    mode: "onTouched",
  });

  // Every opening starts blank — a password must not linger from the last one.
  useEffect(() => {
    if (open) {
      form.reset(EMPTY);
      setError(null);
    }
  }, [open]);

  const submit = form.handleSubmit((values) =>
    start(async () => {
      setError(null);
      const res = await createClinicAdminAction(clinicId, values);
      if (!res || "error" in res) {
        setError(res?.error || "تعذّرت إضافة المدير.");
        return;
      }
      toast.success("تم إنشاء حساب المدير — يمكنه تسجيل الدخول الآن");
      onOpenChange(false);
      router.refresh();
    })
  );

  return (
    <Modal
      open={open}
      onClose={() => !pending && onOpenChange(false)}
      title="إضافة مدير بكلمة مرور"
      description="يُنشأ الحساب بالبريد وكلمة المرور المكتوبين هنا ويعمل فوراً، دون إرسال بريد تأكيد أو دعوة. لا يُشترط أن يكون البريد حقيقياً."
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormField
          control={form.control}
          name="fullName"
          label="الاسم"
          autoComplete="off"
          required
        />
        <FormField
          control={form.control}
          type="email"
          name="email"
          label="البريد الإلكتروني"
          hint="يُستخدم لتسجيل الدخول."
          dir="ltr"
          autoComplete="off"
          required
        />
        <FormField
          control={form.control}
          type="password"
          name="password"
          label="كلمة المرور"
          hint="8 أحرف على الأقل. لن تُعرض مرة أخرى، فاحتفظ بها لتسليمها لصاحب الحساب."
          dir="ltr"
          autoComplete="new-password"
          required
        />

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
            إنشاء الحساب
          </Button>
        </div>
      </form>
    </Modal>
  );
}
