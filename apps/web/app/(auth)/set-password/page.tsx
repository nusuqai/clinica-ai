import type { Metadata } from "next";
import { AuthTokenKind } from "@prisma/client";
import { requireAuthLink } from "@/lib/auth";
import SetPasswordForm from "../_components/set-password-form";

// The address holds the link's secret: never pass it on to another site.
export const metadata: Metadata = { referrer: "same-origin" };

// Opened from the invitation email.
export default async function SetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const token = await requireAuthLink((await searchParams).token, AuthTokenKind.PASSWORD);

  return (
    <SetPasswordForm
      token={token}
      title="مرحباً بك 👋"
      subtitle="عيّن كلمة المرور الخاصة بك للبدء في استخدام حسابك"
      submitLabel="حفظ وتفعيل الحساب"
    />
  );
}
