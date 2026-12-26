import { AppointmentStatus, ClinicKind, Role } from "@prisma/client";
import Link from "next/link";
import { getClinicContext, getCurrentUser, roleHome, type ClinicSummary } from "@/lib/auth";
import * as DoctorService from "@clinica/core/server/services/doctors";
import * as AppointmentService from "@clinica/core/server/services/appointments";
import { getSoloDoctor } from "@clinica/core/server/services/clinic-kind";
import { doctorSubtitle } from "@clinica/core/lib/doctor-title";
import { SoloDoctorSection } from "@/components/landing/solo-doctor-section";
import {
  ServicesSection,
  type LandingPackage,
  type LandingService,
} from "@/components/landing/services-section";
import { MyPackagesSection } from "@/components/landing/my-packages-section";
import { listCategories, listPublicServices } from "@clinica/core/server/services/catalog";
import { listPackages, listPatientPackages } from "@clinica/core/server/services/packages";
import { listBranches } from "@clinica/core/server/services/branches";
import { creditLineText } from "@clinica/core/lib/packages";
import { LandingNav } from "@/components/landing/landing-nav";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import {
  MyAppointmentsSection,
  MyAppointmentsSignIn,
  describeWhen,
} from "@/components/landing/my-appointments-section";
import ChatBubble from "@/components/chat/chat-bubble";
import { listPastVisits } from "@clinica/core/server/services/patientPortal";
import { publicDoctorDirectory } from "@clinica/core/server/services/publicSite";
import { listPatientRecordsPage } from "@clinica/core/server/services/treatments";
import { DoctorsClient } from "@/components/landing/doctors-client";
import { completePage, pageRequest } from "@clinica/core/lib/pagination";
import { FeaturesSection } from "@/components/landing/features-section";
import { SpecialtiesSection } from "@/components/landing/specialties-section";
import { StatsSection } from "@/components/landing/stats-section";
import { FAQSection } from "@/components/landing/faq-section";
import { FooterSection } from "@/components/landing/footer-section";
import { Button } from "@/components/ui/button";
import { clinicThemeCss } from "@/lib/brand-colors-server";
import { THEME_INIT_SCRIPT } from "@/components/landing/theme-toggle";
import { landingBody, landingDisplay } from "@/components/landing/landing-fonts";
import { BAND_CANVAS, LANDING_CONTAINER, doctorPhoto } from "@/components/landing/landing-ui";
import {
  BookingStudioProvider,
  BookingStudioSection,
  type StudioDoctor,
} from "@/components/landing/booking-studio";

// Public per-clinic landing page — what `/` serves on a clinic's own subdomain.
// Visitors book here and sign up scoped to this clinic.
export async function ClinicLanding({ clinic }: { clinic: ClinicSummary }) {
  const loginHref = "/login";
  const registerHref = "/register";

  // ── Auth check (who is viewing) ─────────────────────────────────────────────
  // getClinicContext is the single source of truth for access to this clinic, so
  // a platform admin — a member of no clinic but an admin of all of them — gets
  // the same way in here as everywhere else. getCurrentUser stays separate: a
  // visitor signed in to a DIFFERENT clinic is still signed in, they just have
  // no dashboard here to jump to.
  const [user, ctx] = await Promise.all([getCurrentUser(), getClinicContext()]);

  const isAuthenticated = !!user;
  const accessRole: Role | null = ctx?.role ?? null;
  const isPatient = ctx?.role === Role.PATIENT;
  const dashboardHref = ctx ? roleHome(ctx.role) : loginHref;

  // A solo-doctor clinic presents its one doctor instead of a center: no doctor
  // grid, specialty filters or doctor count.
  const isSolo = clinic.kind === ClinicKind.SOLO_DOCTOR;

  // The first page of each history panel: as long as the API's next ones (/api/my).
  const historyPage = pageRequest(1, 10);

  // ── Data (scoped to THIS clinic) ────────────────────────────────────────────
  const [
    soloDoctor,
    doctorStats,
    firstDoctors,
    appointmentCount,
    myUpcoming,
    myStats,
    myPastVisits,
    myRecords,
    myHistoryDoctors,
    catalogServices,
    catalogPackages,
    catalogCategories,
    myPackages,
  ] = await Promise.all([
    isSolo ? getSoloDoctor(clinic.id) : Promise.resolve(null),
    // Counts for the stats + specialty sections; the doctor cards are paged.
    // Neither is shown on a solo clinic.
    isSolo ? Promise.resolve(null) : DoctorService.activeDoctorStats(clinic.id),
    // Every active doctor, once — the doctors section searches them in the browser.
    isSolo ? Promise.resolve(null) : publicDoctorDirectory(clinic.id),
    // Only the number is shown — count, don't load every completed visit.
    AppointmentService.countAppointments(clinic.id, { status: AppointmentStatus.COMPLETED }),
    // A signed-in patient of THIS clinic also sees their own bookings here —
    // scoped to this clinic, so bookings made at another clinic never show up.
    isPatient && ctx
      ? AppointmentService.getPatientAppointments(ctx.user.id, {
          clinicId: clinic.id,
          upcoming: true,
          limit: 6,
        })
      : Promise.resolve(null),
    isPatient && ctx
      ? AppointmentService.getPatientStats(ctx.user.id, clinic.id)
      : Promise.resolve(null),
    // First pages of the history panels (unfiltered); the rest load on scroll.
    isPatient && ctx
      ? listPastVisits(clinic.id, ctx.user.id, {}, historyPage)
      : Promise.resolve(null),
    isPatient && ctx
      ? listPatientRecordsPage({ clinicId: clinic.id, patientId: ctx.user.id }, {}, historyPage)
      : Promise.resolve(null),
    isPatient && ctx
      ? DoctorService.listPatientHistoryDoctors(clinic.id, ctx.user.id)
      : Promise.resolve([]),
    // The service catalog + packages (public); a patient also sees their packages.
    listPublicServices(clinic.id),
    listPackages(clinic.id, null),
    listCategories(clinic.id),
    isPatient && ctx ? listPatientPackages(clinic.id, ctx.user.id) : Promise.resolve([]),
  ]);
  // Public shapes only — AI-only notes never reach the browser.
  const landingServices: LandingService[] = catalogServices.map((sv) => ({
    id: sv.id,
    name: sv.name,
    categoryId: sv.categoryId,
    categoryName: sv.categoryName,
    pricingType: sv.pricingType,
    unitLabel: sv.unitLabel,
    description: sv.description,
    durationMin: sv.durationMin,
    bookable: sv.bookable,
    price: sv.price,
    offer: sv.offer
      ? { label: sv.offer.label, price: sv.offer.price, endsAt: sv.offer.endsAt }
      : null,
    tiers: sv.tiers,
  }));
  const categoryName = Object.fromEntries(catalogCategories.map((c) => [c.id, c.name]));
  const serviceName = Object.fromEntries(catalogServices.map((sv) => [sv.id, sv.name]));
  const activeBranches = await listBranches(clinic.id, { activeOnly: true });
  const landingPackages: LandingPackage[] = catalogPackages
    .filter(
      (pk) => pk.isActive && catalogCategories.some((c) => c.id === pk.categoryId && c.isActive)
    )
    .map((pk) => ({
      id: pk.id,
      name: pk.name,
      categoryName: categoryName[pk.categoryId] ?? "",
      description: pk.description,
      terms: pk.terms,
      includes: pk.items.map((i) =>
        creditLineText(i, { category: (id) => categoryName[id], service: (id) => serviceName[id] })
      ),
      price: pk.price,
      validityDays: pk.validityDays,
      branches: activeBranches
        .filter((b) => pk.allBranches || pk.branches.some((r) => r.branchId === b.id))
        .map((b) => ({ id: b.id, name: b.name })),
    }));
  const nextAppointment = myUpcoming?.[0]
    ? { doctorName: myUpcoming[0].doctor.profile.fullName, when: describeWhen(myUpcoming[0]) }
    : null;

  const doctorCount = doctorStats?.count ?? 0;
  const specialties = doctorStats?.bySpecialty ?? [];
  const soloSubtitle = soloDoctor
    ? doctorSubtitle(soloDoctor.title, soloDoctor.specialty, soloDoctor.sex)
    : null;
  const solo = isSolo
    ? {
        doctorName: soloDoctor?.fullName ?? null,
        subtitle: soloSubtitle,
        yearsOfExperience: soloDoctor?.yearsOfExperience ?? null,
      }
    : null;
  const doctorsLabel = isSolo ? "الطبيب" : "الأطباء";
  // The clinic's own colours (saved, or taken from its logo) re-theme this site.
  const themeCss = await clinicThemeCss(clinic);
  // Solo clinic: its doctor is preselected in the booking section.
  const soloStudioDoctor: StudioDoctor | null = soloDoctor
    ? {
        id: soloDoctor.id,
        name: soloDoctor.fullName,
        displayName: `د. ${soloDoctor.fullName}`,
        specialty: soloSubtitle ?? "",
        services: soloDoctor.services,
        photo: doctorPhoto(soloDoctor.sex),
      }
    : null;
  // Section numbers follow what's on the page: doctors, services, packages,
  // booking, then (after the how-to-book steps) the patient's own appointments
  // and past visits.
  const bookingIndex =
    1 + (landingServices.length > 0 ? 1 : 0) + (landingPackages.length > 0 ? 1 : 0) + 1;
  const appointmentsHref = isPatient ? `${dashboardHref}/appointments` : undefined;

  return (
    <div
      className={`landing-fonts ${landingDisplay.variable} ${landingBody.variable} flex min-h-screen flex-col bg-background text-text`}
    >
      {/* Restore the visitor's light / dark choice before the page paints. */}
      <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      {themeCss && <style>{themeCss}</style>}
      <LandingNav
        isAuthenticated={isAuthenticated}
        isPatient={isPatient}
        userName={isPatient ? (ctx?.user.profile.fullName ?? null) : null}
        dashboardHref={dashboardHref}
        brandName={clinic.name}
        logoUrl={clinic.logoUrl}
        homeHref="/"
        loginHref={loginHref}
        registerHref={registerHref}
        doctorsLabel={doctorsLabel}
        hasServices={landingServices.length > 0}
        hasPackages={landingPackages.length > 0}
      />

      {/* Quick jump to the staff dashboard for a doctor/admin viewing the landing.
          Patients have no dashboard — this page IS their home — so it's not shown
          to them. */}
      {accessRole && accessRole !== Role.PATIENT && (
        <div className="fixed left-1/2 top-32 z-40 -translate-x-1/2 xl:top-20">
          <Button
            asChild
            variant="ghost"
            className="h-auto rounded-full bg-primary/90 px-5 py-2 text-sm text-white shadow-lg backdrop-blur transition-opacity hover:bg-primary/90 hover:text-white hover:opacity-90"
          >
            <Link href={dashboardHref}>الذهاب إلى لوحة التحكم</Link>
          </Button>
        </div>
      )}

      <BookingStudioProvider
        initialDoctor={soloStudioDoctor}
        clinic={{ name: clinic.name, logoUrl: clinic.logoUrl }}
      >
        <main className="flex-1">
          <HeroSection
            logoUrl={clinic.logoUrl}
            serviceCount={landingServices.length}
            packageCount={landingPackages.length}
            doctorCount={doctorCount}
            appointmentCount={appointmentCount}
            isAuthenticated={isAuthenticated}
            clinicName={clinic.name}
            nextAppointment={nextAppointment}
            solo={solo}
          />

          <section className={BAND_CANVAS}>
            <div className={LANDING_CONTAINER}>
              {isSolo ? (
                <SoloDoctorSection
                  doctor={soloDoctor}
                  isAuthenticated={isAuthenticated}
                  isPatient={isPatient}
                  appointmentsHref={appointmentsHref}
                  loginHref={loginHref}
                  registerHref={registerHref}
                />
              ) : (
                firstDoctors && (
                  <DoctorsClient
                    doctors={firstDoctors}
                    specialties={specialties}
                    isAuthenticated={isAuthenticated}
                    isPatient={isPatient}
                    appointmentsHref={appointmentsHref}
                    loginHref={loginHref}
                    registerHref={registerHref}
                  />
                )
              )}
            </div>
          </section>

          <ServicesSection
            services={landingServices}
            packages={landingPackages}
            isAuthenticated={isAuthenticated}
            isPatient={isPatient}
            appointmentsHref={appointmentsHref}
            loginHref={loginHref}
            registerHref={registerHref}
          />

          <BookingStudioSection
            index={bookingIndex}
            initialDoctors={isSolo || !firstDoctors ? null : completePage(firstDoctors)}
            isAuthenticated={isAuthenticated}
            isPatient={isPatient}
            appointmentsHref={appointmentsHref}
            loginHref={loginHref}
            registerHref={registerHref}
          />

          <HowItWorksSection solo={isSolo} />
          {myUpcoming && myStats && myPastVisits && myRecords ? (
            <MyAppointmentsSection
              index={bookingIndex + 1}
              clinicName={clinic.name}
              appointments={myUpcoming}
              pastVisits={myPastVisits}
              records={myRecords}
              historyDoctors={myHistoryDoctors}
              stats={myStats}
            />
          ) : (
            // Visitors (and staff) still get the "مواعيدي" tab's section: a
            // prompt to sign in as a patient.
            <MyAppointmentsSignIn
              index={bookingIndex + 1}
              isAuthenticated={isAuthenticated}
              loginHref={loginHref}
              registerHref={registerHref}
            />
          )}

          {isPatient && (
            <MyPackagesSection
              packages={myPackages}
              names={{ categories: categoryName, services: serviceName }}
            />
          )}

          <FeaturesSection solo={isSolo} />
          {!isSolo && <SpecialtiesSection specialties={specialties} />}
          <StatsSection doctorCount={doctorCount} appointmentCount={appointmentCount} solo={solo} />
          <FAQSection solo={isSolo} />
        </main>
      </BookingStudioProvider>

      <FooterSection
        brandName={clinic.name}
        tagline={
          isSolo
            ? `${clinic.name} — احجز موعدك ${soloDoctor ? `مع د. ${soloDoctor.fullName} ` : ""}بسهولة وأمان`
            : `${clinic.name} — احجز موعدك مع أطبائنا بسهولة وأمان`
        }
        doctorsLabel={doctorsLabel}
        loginHref={loginHref}
        registerHref={registerHref}
        hasServices={landingServices.length > 0}
        hasPackages={landingPackages.length > 0}
      />

      {/* AI assistant — for patients and visitors only. A signed-in patient chats
          with their clinic's agent; an anonymous visitor chats as a guest (info
          only, told to sign in / register before booking). Hidden for the clinic's
          team (admins, staff, doctors) and for a platform admin: the assistant
          has nothing to do for them — they work from the dashboard and the inbox. */}
      {(!ctx || isPatient) && <ChatBubble guest={!isAuthenticated} />}
    </div>
  );
}
