import type { Metadata } from "next";
import { Suspense } from "react";
import { getHostClinic, getHostClinicOrNotFound } from "@/lib/auth";
import { ClinicHome, clinicHomeMetadata } from "@/components/site/clinic-home";
import { LandingSkeleton } from "@/components/landing/landing-skeleton";
import { PlatformLanding } from "@/components/marketing/platform-landing";

// A clinic's own website sets its own title, description and link previews.
export async function generateMetadata(): Promise<Metadata> {
  const clinic = await getHostClinic();
  return clinic ? clinicHomeMetadata(clinic, null) : {};
}

// `/` is host-dependent: a clinic's subdomain serves that clinic's website
// (its published site, the older shared landing page, or an under-construction
// page — see components/site/clinic-home.tsx), and the root domain serves the
// master SaaS landing page (components/marketing/platform-landing.tsx).
//
// There is no loading.tsx for this route on purpose: a clinic's website must
// arrive whole in the first response. The pages that do show a skeleton while
// loading wrap themselves in <Suspense> (here, and the older clinic landing).
export default async function LandingPage() {
  const clinic = await getHostClinicOrNotFound();
  if (clinic) return <ClinicHome clinic={clinic} requested={null} />;
  return (
    <Suspense fallback={<LandingSkeleton />}>
      <PlatformLanding />
    </Suspense>
  );
}
