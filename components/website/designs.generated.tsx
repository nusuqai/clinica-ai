"use client";

// Written by scripts/website-manifest.mjs. Do not edit.

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { ConfigValues } from "@/lib/website/fields";
import type { SectionProps } from "./define";

export type SectionComponent = ComponentType<SectionProps<ConfigValues>>;

/** Every design by its id, downloaded only where it is shown. */
export const DESIGNS: Record<string, SectionComponent | undefined> = {
  "chat-bubble": dynamic(() =>
    import("./chat/bubble").then((m) => m.chatBubble.Component as SectionComponent)
  ),
  "floating-buttons": dynamic(() =>
    import("./floating/buttons").then((m) => m.floatingButtons.Component as SectionComponent)
  ),
  "account-home": dynamic(() =>
    import("./flows/account").then((m) => m.accountHome.Component as SectionComponent)
  ),
  "account-screens": dynamic(() =>
    import("./flows/auth").then((m) => m.authFlow.Component as SectionComponent)
  ),
  "booking-flow": dynamic(() =>
    import("./flows/booking").then((m) => m.bookingFlow.Component as SectionComponent)
  ),
  "footer-branches": dynamic(() =>
    import("./footers/branches").then((m) => m.branchesFooter.Component as SectionComponent)
  ),
  "footer-invitation": dynamic(() =>
    import("./footers/invitation").then((m) => m.invitationFooter.Component as SectionComponent)
  ),
  "footer-map": dynamic(() =>
    import("./footers/map").then((m) => m.mapFooter.Component as SectionComponent)
  ),
  "footer-sitemap": dynamic(() =>
    import("./footers/sitemap").then((m) => m.sitemapFooter.Component as SectionComponent)
  ),
  "header-directory": dynamic(() =>
    import("./headers/directory").then((m) => m.directoryHeader.Component as SectionComponent)
  ),
  "header-floating": dynamic(() =>
    import("./headers/floating").then((m) => m.floatingHeader.Component as SectionComponent)
  ),
  "header-full-menu": dynamic(() =>
    import("./headers/full-menu").then((m) => m.fullMenuHeader.Component as SectionComponent)
  ),
  "header-info-bar": dynamic(() =>
    import("./headers/info-bar").then((m) => m.infoBarHeader.Component as SectionComponent)
  ),
  "header-sign": dynamic(() =>
    import("./headers/sign").then((m) => m.signHeader.Component as SectionComponent)
  ),
  "about-profile": dynamic(() =>
    import("./sections/about-profile").then((m) => m.profileAbout.Component as SectionComponent)
  ),
  "assess-quiz": dynamic(() =>
    import("./sections/assess-quiz").then((m) => m.quizAssess.Component as SectionComponent)
  ),
  "contact-branches": dynamic(() =>
    import("./sections/contact-branches").then((m) => m.branchesContact.Component as SectionComponent)
  ),
  "custom-section": dynamic(() =>
    import("./sections/custom-section").then((m) => m.customSection.Component as SectionComponent)
  ),
  "doctors-cards": dynamic(() =>
    import("./sections/doctors-cards").then((m) => m.cardsDoctors.Component as SectionComponent)
  ),
  "doctors-directory": dynamic(() =>
    import("./sections/doctors-directory").then((m) => m.directoryDoctors.Component as SectionComponent)
  ),
  "doctors-spotlight": dynamic(() =>
    import("./sections/doctors-spotlight").then((m) => m.spotlightDoctors.Component as SectionComponent)
  ),
  "help-cta": dynamic(() =>
    import("./sections/help-cta").then((m) => m.ctaHelp.Component as SectionComponent)
  ),
  "help-faq": dynamic(() =>
    import("./sections/help-faq").then((m) => m.faqHelp.Component as SectionComponent)
  ),
  "hero-case": dynamic(() =>
    import("./sections/hero-case").then((m) => m.caseHero.Component as SectionComponent)
  ),
  "hero-doctor": dynamic(() =>
    import("./sections/hero-doctor").then((m) => m.doctorHero.Component as SectionComponent)
  ),
  "hero-finder": dynamic(() =>
    import("./sections/hero-finder").then((m) => m.finderHero.Component as SectionComponent)
  ),
  "hero-photo": dynamic(() =>
    import("./sections/hero-photo").then((m) => m.photoHero.Component as SectionComponent)
  ),
  "hero-split": dynamic(() =>
    import("./sections/hero-split").then((m) => m.splitHero.Component as SectionComponent)
  ),
  "hero-stage": dynamic(() =>
    import("./sections/hero-stage").then((m) => m.stageHero.Component as SectionComponent)
  ),
  "hero-video": dynamic(() =>
    import("./sections/hero-video").then((m) => m.videoHero.Component as SectionComponent)
  ),
  "media-gallery": dynamic(() =>
    import("./sections/media-gallery").then((m) => m.galleryMedia.Component as SectionComponent)
  ),
  "media-reels": dynamic(() =>
    import("./sections/media-reels").then((m) => m.reelsMedia.Component as SectionComponent)
  ),
  "offers-packages": dynamic(() =>
    import("./sections/offers-packages").then((m) => m.packagesOffers.Component as SectionComponent)
  ),
  "offers-tickets": dynamic(() =>
    import("./sections/offers-tickets").then((m) => m.ticketsOffers.Component as SectionComponent)
  ),
  "record-doctor": dynamic(() =>
    import("./sections/record-doctor").then((m) => m.doctorRecord.Component as SectionComponent)
  ),
  "record-service": dynamic(() =>
    import("./sections/record-service").then((m) => m.serviceRecord.Component as SectionComponent)
  ),
  "results-cases": dynamic(() =>
    import("./sections/results-cases").then((m) => m.casesResults.Component as SectionComponent)
  ),
  "reviews-results": dynamic(() =>
    import("./sections/reviews-results").then((m) => m.resultsReviews.Component as SectionComponent)
  ),
  "reviews-single": dynamic(() =>
    import("./sections/reviews-single").then((m) => m.singleReviews.Component as SectionComponent)
  ),
  "reviews-slider": dynamic(() =>
    import("./sections/reviews-slider").then((m) => m.sliderReviews.Component as SectionComponent)
  ),
  "reviews-wall": dynamic(() =>
    import("./sections/reviews-wall").then((m) => m.wallReviews.Component as SectionComponent)
  ),
  "services-concerns": dynamic(() =>
    import("./sections/services-concerns").then((m) => m.concernsServices.Component as SectionComponent)
  ),
  "services-diagram": dynamic(() =>
    import("./sections/services-diagram").then((m) => m.diagramServices.Component as SectionComponent)
  ),
  "services-menu": dynamic(() =>
    import("./sections/services-menu").then((m) => m.menuServices.Component as SectionComponent)
  ),
  "services-panels": dynamic(() =>
    import("./sections/services-panels").then((m) => m.panelsServices.Component as SectionComponent)
  ),
  "services-showcase": dynamic(() =>
    import("./sections/services-showcase").then((m) => m.showcaseServices.Component as SectionComponent)
  ),
  "services-tiles": dynamic(() =>
    import("./sections/services-tiles").then((m) => m.tilesServices.Component as SectionComponent)
  ),
  "stats-numbers": dynamic(() =>
    import("./sections/stats-numbers").then((m) => m.numbersStats.Component as SectionComponent)
  ),
  "steps-flow": dynamic(() =>
    import("./sections/steps-flow").then((m) => m.flowSteps.Component as SectionComponent)
  ),
  "trust-facts": dynamic(() =>
    import("./sections/trust-facts").then((m) => m.factsTrust.Component as SectionComponent)
  ),
  "data-list": dynamic(() =>
    import("./sections/data-list").then((m) => m.dataList.Component as SectionComponent)
  ),
  "trust-letter": dynamic(() =>
    import("./sections/trust-letter").then((m) => m.letterTrust.Component as SectionComponent)
  ),
  "trust-steps": dynamic(() =>
    import("./sections/trust-steps").then((m) => m.stepsTrust.Component as SectionComponent)
  ),
  "trust-ticker": dynamic(() =>
    import("./sections/trust-ticker").then((m) => m.tickerTrust.Component as SectionComponent)
  ),
};
