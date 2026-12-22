import type { Metadata } from "next";
import { AuthTokenKind } from "@prisma/client";
import { requireAuthLink } from "@/lib/auth";
import { ConfirmEmailForm } from "../_components/confirm-email-form";

// The address holds the link's secret: never pass it on to another site.
export const metadata: Metadata = { referrer: "same-origin" };

// Opened from the email sent to a new login address. The change waits for the
// button, so a mail scanner that opens the link can't make it.
export default async function ConfirmEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const token = await requireAuthLink((await searchParams).token, AuthTokenKind.EMAIL_CHANGE);
  return <ConfirmEmailForm token={token} />;
}
