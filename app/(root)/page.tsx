import type { Metadata } from "next";
import {
  continueHrefFor,
  getCurrentUser,
  getHostClinic,
  getHostClinicOrNotFound,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LivePage } from "@/components/website/live-page";
import { findPage } from "@/server/services/liveSite";
import { pageMetadata } from "@/server/services/liveSiteSeo";
import { ClinicLanding } from "@/components/landing/clinic-landing";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import {
  SaasHero,
  SaasHowItWorks,
  SaasFeatures,
  RequestClinicSection,
  MarketingFooter,
} from "@/components/marketing/marketing-sections";
import { SaasFaq } from "@/components/marketing/saas-faq";

// `/` is host-dependent: a clinic's subdomain serves the website published for
// it, or the standard landing page while it has none, and the root domain serves the master SaaS landing page below,
// which markets the platform to clinics and routes a signed-in visitor onward
// into their own clinic.
export async function generateMetadata(): Promise<Metadata> {
  const found = (await getHostClinic()) && (await findPage("/"));
  // Nothing here = the titles of the root layout.
  return found && "page" in found ? pageMetadata(found.page) : {};
}

export default async function LandingPage() {
  const clinic = await getHostClinicOrNotFound();
  if (clinic) {
    const found = await findPage("/");
    if (found && "page" in found) return <LivePage live={found.page} />;
    return <ClinicLanding clinic={clinic} />;
  }

  const user = await getCurrentUser();
  const isAuthenticated = !!user;
  const continueHref = user ? await continueHrefFor(user) : "/login";

  const clinicCount = await prisma.clinic.count({ where: { isActive: true } });

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <MarketingNav isAuthenticated={isAuthenticated} continueHref={continueHref} />

      <main className="flex-1">
        <SaasHero
          isAuthenticated={isAuthenticated}
          continueHref={continueHref}
          clinicCount={clinicCount}
        />
        <SaasHowItWorks />
        <SaasFeatures />
        <SaasFaq />
        <RequestClinicSection />
      </main>

      <MarketingFooter />
    </div>
  );
}
