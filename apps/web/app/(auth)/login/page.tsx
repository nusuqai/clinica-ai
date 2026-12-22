import { redirect } from "next/navigation";
import { getHostClinicOrNotFound, signedInHome } from "@/lib/auth";
import { LoginForm } from "../_components/login-form";

// One login page for every host. On a clinic's subdomain it signs in that clinic's
// people; on the root domain, the platform's admins.
export default async function LoginPage() {
  const clinic = await getHostClinicOrNotFound();
  const home = await signedInHome();
  if (home) redirect(home);
  return <LoginForm clinicName={clinic?.name ?? null} />;
}
