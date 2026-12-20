import { ForgotPasswordForm } from "../_components/forgot-password-form";
import { siteScreen, siteScreenMetadata } from "../_components/site-page";

export const generateMetadata = siteScreenMetadata("/forgot-password");

export default async function ForgotPasswordPage() {
  return (await siteScreen("/forgot-password")) ?? <ForgotPasswordForm />;
}
