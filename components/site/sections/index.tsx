import type { Paginated } from "@/lib/pagination";
import type { PublicDoctor } from "@/components/landing/doctors-client";
import type { SiteSection } from "@/lib/site/schema";
import { sectionProps, sectionVariant, type SectionProps } from "@/lib/site/sections";
import { ui } from "@/lib/site/text";
import { SiteBooking } from "../booking-actions";
import { Band, Container, Head, tx, type SiteCtx } from "../primitives";
import { AboutSection, CredentialsSection } from "./about";
import { OffersSection, PackagesSection } from "./catalog";
import { HeroSection } from "./hero";
import { BranchesSection, CtaSection, FaqSection, StatsSection } from "./info";
import { DoctorsSection, SpecialtiesSection, TestimonialsSection } from "./people";
import { ServicesSection } from "./services";

/** What the booking block needs from the page besides the site context. */
export interface BookingInput {
  /** First page of doctors on a center; null on a solo clinic. */
  initialDoctors: Paginated<PublicDoctor> | null;
}

const BOOKING_TITLE = { ar: "احجز موعدك", en: "Book your appointment" };

function BookingSection({
  ctx,
  section,
  props,
  booking,
}: {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"booking">;
  booking: BookingInput;
}) {
  const title = tx(ctx, props.title) ? props.title : BOOKING_TITLE;
  return (
    <Band section={section}>
      <Container>
        <Head ctx={ctx} section={section} title={title} text={props.text} layout="split" />
        {ctx.locale !== "ar" && (
          <p className="-mt-6 mb-8 text-sm text-muted-ink">{ui("bookingLangNote", ctx.locale)}</p>
        )}
        {/* The booking flow is Arabic-only for now, on every site language. */}
        <div dir="rtl" lang="ar">
          <SiteBooking
            initialDoctors={booking.initialDoctors}
            isAuthenticated={ctx.viewer.isAuthenticated}
            isPatient={ctx.viewer.isPatient}
            loginHref={ctx.hrefs.login}
            registerHref={ctx.hrefs.register}
            appointmentsHref={ctx.viewer.isPatient ? ctx.hrefs.account : undefined}
          />
        </div>
      </Container>
    </Band>
  );
}

/** One section of the page, in its chosen variant. */
export function SectionView({
  ctx,
  section,
  booking,
}: {
  ctx: SiteCtx;
  section: SiteSection;
  booking: BookingInput;
}) {
  const variant = sectionVariant(section);
  const shared = { ctx, section, variant };
  switch (section.type) {
    case "hero":
      return <HeroSection {...shared} props={sectionProps("hero", section.props)} />;
    case "about":
      return <AboutSection {...shared} props={sectionProps("about", section.props)} />;
    case "credentials":
      return <CredentialsSection {...shared} props={sectionProps("credentials", section.props)} />;
    case "services":
      return <ServicesSection {...shared} props={sectionProps("services", section.props)} />;
    case "packages":
      return <PackagesSection {...shared} props={sectionProps("packages", section.props)} />;
    case "offers":
      return <OffersSection {...shared} props={sectionProps("offers", section.props)} />;
    case "doctors":
      return <DoctorsSection {...shared} props={sectionProps("doctors", section.props)} />;
    case "specialties":
      return <SpecialtiesSection {...shared} props={sectionProps("specialties", section.props)} />;
    case "stats":
      return <StatsSection {...shared} props={sectionProps("stats", section.props)} />;
    case "testimonials":
      return (
        <TestimonialsSection {...shared} props={sectionProps("testimonials", section.props)} />
      );
    case "faq":
      return <FaqSection {...shared} props={sectionProps("faq", section.props)} />;
    case "branches":
      return <BranchesSection {...shared} props={sectionProps("branches", section.props)} />;
    case "cta":
      return <CtaSection {...shared} props={sectionProps("cta", section.props)} />;
    case "booking":
      return (
        <BookingSection
          ctx={ctx}
          section={section}
          props={sectionProps("booking", section.props)}
          booking={booking}
        />
      );
  }
}
