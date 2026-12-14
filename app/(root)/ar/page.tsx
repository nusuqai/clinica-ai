import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getHostClinic } from "@/lib/auth";
import { ClinicHome, clinicHomeMetadata } from "@/components/site/clinic-home";

// A clinic website in its second language. Exists only on a clinic's own
// address, and only when the site has this language switched on.

export async function generateMetadata(): Promise<Metadata> {
  const clinic = await getHostClinic();
  return clinic ? clinicHomeMetadata(clinic, "ar") : {};
}

export default async function LocalizedHomePage() {
  const clinic = await getHostClinic();
  if (!clinic) notFound();
  return <ClinicHome clinic={clinic} requested="ar" />;
}
