import { notFound, redirect } from "next/navigation";
import { getHostClinic, signedInHome } from "@/lib/auth";
import { RegisterForm } from "../_components/register-form";

// Self sign-up only exists inside a clinic — an account is always created as a
// patient OF a clinic. The middleware already keeps this off the root domain.
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ phone?: string }>;
}) {
  const { phone } = await searchParams;
  const clinic = await getHostClinic();
  if (!clinic) notFound();
  const home = await signedInHome();
  if (home) redirect(home);

  return <RegisterForm clinicName={clinic.name} initialPhone={phone ?? ""} />;
}
