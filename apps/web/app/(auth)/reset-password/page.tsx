import type { Metadata } from "next";
import { AuthTokenKind } from "@prisma/client";
import { requireAuthLink } from "@/lib/auth";
import SetPasswordForm from "../_components/set-password-form";

// The address holds the link's secret: never pass it on to another site.
export const metadata: Metadata = { referrer: "same-origin" };

// Opened from the password reset email.
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const token = await requireAuthLink((await searchParams).token, AuthTokenKind.PASSWORD);

  return (
    <SetPasswordForm
      token={token}
      title="إعادة تعيين كلمة المرور 🔐"
      subtitle="اختر كلمة مرور جديدة لحسابك"
      submitLabel="تحديث كلمة المرور"
    />
  );
}
