import "#server-only";
import { createAuthLink } from "../auth/links";
import { sendEmail, type SendEmailResult } from "./resend";
import { clinicUrl } from "../clinic-url";
import {
  clinicApprovedInviteEmail,
  clinicCreatedInviteEmail,
  accountInviteEmail,
  teamInviteEmail,
  passwordResetEmail,
  emailChangeEmail,
  signupOtpEmail,
} from "./templates";

// The emails around signing in. Each link is minted here (lib/auth/links.ts) and
// opens on the clinic's own site; `clinicSlug: null` means the root domain, for
// platform admins and for a clinic whose address isn't live yet.

// ─── Public senders ───────────────────────────────────────────────────────────

/** Clinic request approved → invite the admin to set their password. */
export async function sendClinicApprovedInvite(args: {
  userId: string;
  email: string;
  name: string;
  clinicName: string;
  /** Opens the link on this clinic's host. */
  clinicSlug?: string | null;
}): Promise<SendEmailResult> {
  const url = await createAuthLink({
    userId: args.userId,
    page: "/set-password",
    clinicSlug: args.clinicSlug,
  });
  const { subject, html } = clinicApprovedInviteEmail({
    requesterName: args.name,
    clinicName: args.clinicName,
    actionUrl: url,
  });
  return sendEmail({ to: args.email, subject, html });
}

/** Platform admin created a clinic → invite the clinic admin to set a password. */
export async function sendClinicCreatedInvite(args: {
  userId: string;
  email: string;
  name: string;
  clinicName: string;
  /** Opens the link on this clinic's host. */
  clinicSlug?: string | null;
}): Promise<SendEmailResult> {
  const url = await createAuthLink({
    userId: args.userId,
    page: "/set-password",
    clinicSlug: args.clinicSlug,
  });
  const { subject, html } = clinicCreatedInviteEmail({
    adminName: args.name,
    clinicName: args.clinicName,
    actionUrl: url,
  });
  return sendEmail({ to: args.email, subject, html });
}

/**
 * Web-account claim invite: a WhatsApp patient set a real email on their existing
 * account and now needs to set a password. Same recovery→/set-password bridge as
 * the clinic invites, but with patient-facing copy.
 */
export async function sendAccountInvite(args: {
  userId: string;
  email: string;
  name: string | null;
  clinicName: string;
  /** Opens the link on this clinic's host. */
  clinicSlug?: string | null;
}): Promise<SendEmailResult> {
  const url = await createAuthLink({
    userId: args.userId,
    page: "/set-password",
    clinicSlug: args.clinicSlug,
  });
  const { subject, html } = accountInviteEmail({
    name: args.name,
    clinicName: args.clinicName,
    actionUrl: url,
  });
  return sendEmail({ to: args.email, subject, html });
}

/**
 * Team invite: a clinic admin added someone to the clinic's team. A brand-new
 * account gets the recovery→/set-password bridge; an account that already has a
 * password is simply pointed at the clinic's login. Both open on the clinic's host.
 */
export async function sendTeamInvite(args: {
  userId: string;
  email: string;
  name: string | null;
  clinicName: string;
  roleName: string;
  isNewAccount: boolean;
  /** The clinic they were added to — both links open on its host. */
  clinicSlug: string;
}): Promise<SendEmailResult> {
  const url = args.isNewAccount
    ? await createAuthLink({
        userId: args.userId,
        page: "/set-password",
        clinicSlug: args.clinicSlug,
      })
    : clinicUrl(args.clinicSlug, "/login");
  const { subject, html } = teamInviteEmail({
    name: args.name,
    clinicName: args.clinicName,
    roleName: args.roleName,
    actionUrl: url,
    isNewAccount: args.isNewAccount,
  });
  return sendEmail({ to: args.email, subject, html });
}

/** Forgot-password → send a branded recovery link. */
export async function sendPasswordReset(args: {
  userId: string;
  email: string;
  name: string | null;
  /** Opens the link on this clinic's host. */
  clinicSlug?: string | null;
}): Promise<SendEmailResult> {
  const url = await createAuthLink({
    userId: args.userId,
    page: "/reset-password",
    clinicSlug: args.clinicSlug,
  });
  const { subject, html } = passwordResetEmail({ name: args.name, actionUrl: url });
  return sendEmail({ to: args.email, subject, html });
}

/** The code that confirms a sign-up's email. */
export async function sendSignupCode(args: {
  email: string;
  name: string;
  clinicName: string;
  code: string;
}): Promise<SendEmailResult> {
  // Without a Resend key the email is skipped, so show the code to the developer.
  if (!process.env.RESEND_API_KEY && process.env.NODE_ENV !== "production") {
    console.warn(`[email][dev] signup code for ${args.email}: ${args.code}`);
  }
  const { subject, html } = signupOtpEmail(args);
  return sendEmail({ to: args.email, subject, html });
}

/** Email change → send a branded confirmation to the NEW address. */
export async function sendEmailChange(args: {
  userId: string;
  newEmail: string;
  name: string | null;
  /** Opens the link on this clinic's host. */
  clinicSlug?: string | null;
}): Promise<SendEmailResult> {
  const url = await createAuthLink({
    userId: args.userId,
    page: "/confirm-email",
    clinicSlug: args.clinicSlug,
    newEmail: args.newEmail,
  });
  const { subject, html } = emailChangeEmail({
    name: args.name,
    newEmail: args.newEmail,
    actionUrl: url,
  });
  return sendEmail({ to: args.newEmail, subject, html });
}
