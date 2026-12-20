import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getHostSite } from "@/server/services/liveSite";
import { AuthShell } from "../_components/auth-shell";
import SetPasswordForm from "../_components/set-password-form";

export default async function SetPasswordPage() {
  // Reachable only with an active invite session (opened by /auth/confirm).
  // Without one there's nothing to authorize the password, so send to login.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const form = (
    <SetPasswordForm
      title="مرحباً بك 👋"
      subtitle="عيّن كلمة المرور الخاصة بك للبدء في استخدام حسابك"
      submitLabel="حفظ وتفعيل الحساب"
    />
  );
  // For invited staff too, so it keeps the standard look on every host.
  return (await getHostSite()) ? <AuthShell>{form}</AuthShell> : form;
}
