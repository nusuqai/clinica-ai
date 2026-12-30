"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { createClinicMemberAction } from "@/server/actions/clinics";
import {
  createClinicMemberSchema,
  type CreateClinicMemberValues,
} from "@clinica/core/lib/validations/platform";
import Modal from "@/components/admin/modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export interface ClinicTeamMember {
  id: string;
  fullName: string;
  email: string;
  hasSignedIn: boolean;
  isAdmin: boolean;
  /** Staff: their clinic role's name (null = no role yet). */
  roleName: string | null;
  /** Staff limited to some branches: their names; null = every branch. */
  branchNames: string[] | null;
}

type Option = { id: string; name: string };

const EMPTY: CreateClinicMemberValues = {
  fullName: "",
  email: "",
  password: "",
  kind: "admin",
  roleId: "",
  allBranches: true,
  branchIds: [],
};

const hintCls = "font-sans text-xs text-muted-foreground";
const errorCls = "font-sans text-xs text-destructive";
const checkRowCls = "flex cursor-pointer items-center gap-2 font-sans text-sm text-foreground";

/**
 * The clinic's team (managers and staff), and the way to add someone directly:
 * an email and a password typed here, live at once, with no email sent. A
 * manager runs the whole clinic; staff work under one of the clinic's roles,
 * in every branch or only some.
 */
export default function ClinicTeam({
  clinicId,
  members,
  roles,
  branches,
}: {
  clinicId: string;
  members: ClinicTeamMember[];
  roles: Option[];
  branches: Option[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-4">
      {members.length === 0 ? (
        <p className="font-sans text-sm text-muted-foreground">
          لا يوجد أحد في فريق هذه العيادة بعد.
        </p>
      ) : (
        <ul className="divide-y divide-border/60">
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0 font-sans">
                <p className="truncate text-sm font-medium text-foreground">{m.fullName || "—"}</p>
                <p className="truncate text-start text-xs text-muted-foreground" dir="ltr">
                  {m.email || "—"}
                </p>
                {!m.isAdmin && (
                  <p className="truncate text-xs text-muted-foreground">
                    {m.branchNames ? m.branchNames.join("، ") : "كل الفروع"}
                  </p>
                )}
              </div>
              <div className="flex flex-shrink-0 flex-wrap items-center justify-end gap-1.5">
                <Badge variant={m.isAdmin ? "default" : "muted"}>
                  {m.isAdmin ? "مدير" : (m.roleName ?? "موظف بلا دور")}
                </Badge>
                {!m.hasSignedIn && <Badge variant="warning">لم يسجّل الدخول بعد</Badge>}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <UserPlus />
        إضافة شخص للعيادة
      </Button>

      <AddMemberDialog
        clinicId={clinicId}
        roles={roles}
        branches={branches}
        open={open}
        onOpenChange={setOpen}
      />
    </div>
  );
}

function AddMemberDialog({
  clinicId,
  roles,
  branches,
  open,
  onOpenChange,
}: {
  clinicId: string;
  roles: Option[];
  branches: Option[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<CreateClinicMemberValues>({
    resolver: zodResolver(createClinicMemberSchema),
    defaultValues: EMPTY,
    mode: "onTouched",
  });
  const kind = useWatch({ control: form.control, name: "kind" });
  const allBranches = useWatch({ control: form.control, name: "allBranches" });
  const branchIds = useWatch({ control: form.control, name: "branchIds" });
  const errors = form.formState.errors;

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
      const res = await createClinicMemberAction(clinicId, values);
      if (!res || "error" in res) {
        setError(res?.error || "تعذّرت إضافة الحساب.");
        return;
      }
      toast.success("تم إنشاء الحساب — يمكن تسجيل الدخول به الآن");
      onOpenChange(false);
      router.refresh();
    })
  );

  const toggleBranch = (id: string, on: boolean) =>
    form.setValue("branchIds", on ? [...branchIds, id] : branchIds.filter((b) => b !== id), {
      shouldValidate: form.formState.isSubmitted,
    });

  return (
    <Modal
      open={open}
      onClose={() => !pending && onOpenChange(false)}
      title="إضافة شخص للعيادة"
      description="يُنشأ الحساب بالبريد وكلمة المرور المكتوبين هنا ويعمل فوراً، دون إرسال بريد تأكيد أو دعوة. لا يُشترط أن يكون البريد حقيقياً."
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="space-y-2">
          <p className="font-sans text-sm font-medium text-foreground">نوع الحساب</p>
          <ToggleGroup
            type="single"
            variant="outline"
            value={kind}
            onValueChange={(v) => v && form.setValue("kind", v as "admin" | "staff")}
            className="justify-start"
          >
            <ToggleGroupItem value="admin" className="px-4">
              مدير
            </ToggleGroupItem>
            <ToggleGroupItem value="staff" className="px-4">
              موظف
            </ToggleGroupItem>
          </ToggleGroup>
          <p className={hintCls}>
            {kind === "admin"
              ? "صلاحية كاملة على لوحة تحكم العيادة وكل فروعها."
              : "صلاحيات دور من أدوار العيادة، في كل الفروع أو في فروع محددة."}
          </p>
        </div>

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

        {kind === "staff" && (
          <>
            {roles.length === 0 ? (
              <p className={errorCls}>
                لا توجد أدوار في هذه العيادة بعد. أضف دوراً من صفحة الفريق في لوحة العيادة أولاً.
              </p>
            ) : (
              <FormField
                control={form.control}
                type="select"
                name="roleId"
                label="الدور"
                placeholder="اختر الدور"
                options={roles.map((r) => ({ value: r.id, label: r.name }))}
                required
              />
            )}

            <div className="space-y-2">
              <p className="font-sans text-sm font-medium text-foreground">الفروع</p>
              <label className={checkRowCls}>
                <Checkbox
                  checked={allBranches}
                  onCheckedChange={(v) =>
                    form.setValue("allBranches", v === true, {
                      shouldValidate: form.formState.isSubmitted,
                    })
                  }
                />
                كل الفروع
              </label>
              {!allBranches && (
                <div className="grid grid-cols-1 gap-2 rounded-xl border border-border p-3 sm:grid-cols-2">
                  {branches.map((b) => (
                    <label key={b.id} className={checkRowCls}>
                      <Checkbox
                        checked={branchIds.includes(b.id)}
                        onCheckedChange={(v) => toggleBranch(b.id, v === true)}
                      />
                      {b.name}
                    </label>
                  ))}
                </div>
              )}
              {errors.branchIds && <p className={errorCls}>{errors.branchIds.message}</p>}
            </div>
          </>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-border pt-5">
          {error && <p className="me-auto text-sm text-destructive">{error}</p>}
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
