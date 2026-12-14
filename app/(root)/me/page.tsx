import "@/components/site/site.css";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Role } from "@prisma/client";
import ChatBubble from "@/components/chat/chat-bubble";
import { MyAppointmentsSection } from "@/components/landing/my-appointments-section";
import { MyPackagesSection } from "@/components/landing/my-packages-section";
import { fontFamilies } from "@/components/site/site-fonts";
import { constructionTheme } from "@/components/site/under-construction";
import { getClinicContext, getHostClinic, roleHome } from "@/lib/auth";
import { siteThemeCss } from "@/lib/site/theme";
import { pick } from "@/lib/site/text";
import {
  myHistoryDoctorsAction,
  myPastVisitsPageAction,
  myRecordsPageAction,
} from "@/server/actions/patient";
import * as AppointmentService from "@/server/services/appointments";
import { listCategories, listPublicServices } from "@/server/services/catalog";
import { listPatientPackages } from "@/server/services/packages";
import { getHomeView } from "@/server/services/site";

// The patient's own page on a clinic's website: upcoming appointments, past
// visits, the treatment record and active packages. It wears the site's theme.
// (Clinics still on the older shared landing page show all of this on `/`.)

export const metadata: Metadata = {
  title: "حسابي",
  robots: { index: false, follow: false },
};

export default async function MyAccountPage() {
  const clinic = await getHostClinic();
  if (!clinic) notFound();
  const [home, ctx] = await Promise.all([getHomeView(clinic.id), getClinicContext()]);
  if (home.view === "legacy") redirect("/#my-appointments");
  if (!ctx) redirect("/login");
  if (ctx.role !== Role.PATIENT) redirect(roleHome(ctx.role));

  const [upcoming, stats, pastVisits, records, historyDoctors, packages, categories, services] =
    await Promise.all([
      AppointmentService.getPatientAppointments(ctx.user.id, {
        clinicId: clinic.id,
        upcoming: true,
        limit: 6,
      }),
      AppointmentService.getPatientStats(ctx.user.id, clinic.id),
      myPastVisitsPageAction({}, 1),
      myRecordsPageAction({}, 1),
      myHistoryDoctorsAction(),
      listPatientPackages(clinic.id, ctx.user.id),
      listCategories(clinic.id),
      listPublicServices(clinic.id),
    ]);

  // The published site's look; before the first publish, the neutral one of the
  // under-construction page.
  const theme = home.view === "site" ? home.doc.theme : constructionTheme(clinic);
  const name = (home.view === "site" ? pick(home.doc.brand.name, "ar") : "") || clinic.name;
  const logoUrl = (home.view === "site" ? home.doc.brand.logoUrl : null) ?? clinic.logoUrl;

  return (
    // The patient area is Arabic on every site language, like the booking flow.
    <div className="site-root flex min-h-screen flex-col" dir="rtl" lang="ar" data-motion="none">
      <style
        dangerouslySetInnerHTML={{ __html: siteThemeCss(theme, fontFamilies(theme.fontPair)) }}
      />
      <header className="border-b border-line">
        <div className="site-container flex h-[4.5rem] items-center justify-between gap-4">
          {/* A full load on purpose: the site's home may be in another language,
              and <html lang dir> is set per document (lib/site/document-locale.ts). */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="flex min-w-0 items-center gap-3">
            {logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- logos may be SVG / ICO
              <img
                src={logoUrl}
                alt=""
                width={40}
                height={40}
                className="h-10 w-10 shrink-0 object-contain"
              />
            )}
            <span className="site-display truncate text-[1.15rem] font-semibold text-heading">
              {name}
            </span>
          </a>
          <nav className="flex shrink-0 items-center gap-5 text-[0.95rem]">
            <a href="/profile" className="text-text/80 hover:text-heading">
              بياناتي
            </a>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full load, as above */}
            <a
              href="/#book"
              className="site-btn bg-primary text-primary-foreground hover:bg-primary/90"
              data-size="sm"
            >
              احجز موعداً
            </a>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <MyAppointmentsSection
          clinicName={clinic.name}
          appointments={upcoming}
          pastVisits={pastVisits}
          records={records}
          historyDoctors={historyDoctors}
          stats={stats}
        />
        <MyPackagesSection
          packages={packages}
          names={{
            categories: Object.fromEntries(categories.map((c) => [c.id, c.name])),
            services: Object.fromEntries(services.map((s) => [s.id, s.name])),
          }}
        />
      </main>
      <ChatBubble />
    </div>
  );
}
