import { continueHrefFor, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MarketingNav, SaasFaq } from "./lazy";
import {
  SaasHero,
  SaasHowItWorks,
  SaasFeatures,
  RequestClinicSection,
  MarketingFooter,
} from "./marketing-sections";

/**
 * The master SaaS landing page on the root domain: it markets the platform to
 * clinics and routes a signed-in visitor onward into their own clinic.
 */
export async function PlatformLanding() {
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
