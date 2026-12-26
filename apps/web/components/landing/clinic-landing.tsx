import { ClinicKind, Role } from "@prisma/client";
import Link from "next/link";
import { getClinicContext, getCurrentUser, roleHome, type ClinicSummary } from "@/lib/auth";
import type { clinicHome, patientHome } from "@clinica/core/server/screens/site";
import { load } from "@/lib/api";
import { doctorSubtitle } from "@clinica/core/lib/doctor-title";
import { SoloDoctorSection } from "@/components/landing/solo-doctor-section";
import { ServicesSection } from "@/components/landing/services-section";
import { MyPackagesSection } from "@/components/landing/my-packages-section";
import { LandingNav } from "@/components/landing/landing-nav";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import {
  MyAppointmentsSection,
  MyAppointmentsSignIn,
  describeWhen,
} from "@/components/landing/my-appointments-section";
import ChatBubble from "@/components/chat/chat-bubble";
import { DoctorsClient } from "@/components/landing/doctors-client";
import { completePage } from "@clinica/core/lib/pagination";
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

  const [home, mine] = await Promise.all([
    load<typeof clinicHome>("site"),
    // A signed-in patient of THIS clinic also sees their own bookings here.
    isPatient ? load<typeof patientHome>("my/home") : null,
  ]);
  const { soloDoctor, doctorStats, services, packages, appointmentCount } = home;
  const nextAppointment = mine?.upcoming[0]
    ? {
        doctorName: mine.upcoming[0].doctor.profile.fullName,
        when: describeWhen(mine.upcoming[0]),
      }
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
  const bookingIndex = 1 + (services.length > 0 ? 1 : 0) + (packages.length > 0 ? 1 : 0) + 1;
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
        hasServices={services.length > 0}
        hasPackages={packages.length > 0}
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
            serviceCount={services.length}
            packageCount={packages.length}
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
                home.doctors && (
                  <DoctorsClient
                    doctors={home.doctors}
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
            services={services}
            packages={packages}
            isAuthenticated={isAuthenticated}
            isPatient={isPatient}
            appointmentsHref={appointmentsHref}
            loginHref={loginHref}
            registerHref={registerHref}
          />

          <BookingStudioSection
            index={bookingIndex}
            initialDoctors={isSolo || !home.doctors ? null : completePage(home.doctors)}
            isAuthenticated={isAuthenticated}
            isPatient={isPatient}
            appointmentsHref={appointmentsHref}
            loginHref={loginHref}
            registerHref={registerHref}
          />

          <HowItWorksSection solo={isSolo} />
          {mine ? (
            <MyAppointmentsSection
              index={bookingIndex + 1}
              clinicName={clinic.name}
              appointments={mine.upcoming}
              pastVisits={mine.pastVisits}
              records={mine.records}
              historyDoctors={mine.historyDoctors}
              stats={mine.stats}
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

          {mine && <MyPackagesSection packages={mine.packages} names={mine.names} />}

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
        hasServices={services.length > 0}
        hasPackages={packages.length > 0}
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
