import type { ComponentCategory, SiteComponent } from "./define";
import { branchesFooter } from "./footers/branches";
import { invitationFooter } from "./footers/invitation";
import { mapFooter } from "./footers/map";
import { sitemapFooter } from "./footers/sitemap";
import { centeredHeader } from "./headers/centered";
import { directoryHeader } from "./headers/directory";
import { floatingHeader } from "./headers/floating";
import { infoBarHeader } from "./headers/info-bar";
import { cardsDoctors } from "./sections/doctors-cards";
import { directoryDoctors } from "./sections/doctors-directory";
import { spotlightDoctors } from "./sections/doctors-spotlight";
import { ctaHelp } from "./sections/help-cta";
import { faqHelp } from "./sections/help-faq";
import { doctorHero } from "./sections/hero-doctor";
import { finderHero } from "./sections/hero-finder";
import { photoHero } from "./sections/hero-photo";
import { splitHero } from "./sections/hero-split";
import { packagesOffers } from "./sections/offers-packages";
import { ticketsOffers } from "./sections/offers-tickets";
import { resultsReviews } from "./sections/reviews-results";
import { singleReviews } from "./sections/reviews-single";
import { wallReviews } from "./sections/reviews-wall";
import { concernsServices } from "./sections/services-concerns";
import { menuServices } from "./sections/services-menu";
import { tilesServices } from "./sections/services-tiles";
import { factsTrust } from "./sections/trust-facts";
import { insuranceTrust } from "./sections/trust-insurance";
import { letterTrust } from "./sections/trust-letter";
import { stepsTrust } from "./sections/trust-steps";
import { profileAbout } from "./sections/about-profile";
import { quizAssess } from "./sections/assess-quiz";
import { branchesContact } from "./sections/contact-branches";
import { customSection } from "./sections/custom-section";
import { caseHero } from "./sections/hero-case";
import { stageHero } from "./sections/hero-stage";
import { videoHero } from "./sections/hero-video";
import { galleryMedia } from "./sections/media-gallery";
import { reelsMedia } from "./sections/media-reels";
import { casesResults } from "./sections/results-cases";
import { sliderReviews } from "./sections/reviews-slider";
import { diagramServices } from "./sections/services-diagram";
import { panelsServices } from "./sections/services-panels";
import { showcaseServices } from "./sections/services-showcase";
import { numbersStats } from "./sections/stats-numbers";
import { flowSteps } from "./sections/steps-flow";
import { tickerTrust } from "./sections/trust-ticker";

/**
 * Every website component. Adding one here is all it takes to show it in the
 * catalogue with its config panel.
 */
export const SITE_COMPONENTS: SiteComponent[] = [
  infoBarHeader,
  floatingHeader,
  centeredHeader,
  directoryHeader,
  stageHero,
  caseHero,
  videoHero,
  finderHero,
  photoHero,
  splitHero,
  doctorHero,
  profileAbout,
  flowSteps,
  letterTrust,
  stepsTrust,
  showcaseServices,
  panelsServices,
  diagramServices,
  concernsServices,
  tilesServices,
  menuServices,
  cardsDoctors,
  spotlightDoctors,
  directoryDoctors,
  packagesOffers,
  ticketsOffers,
  casesResults,
  resultsReviews,
  galleryMedia,
  reelsMedia,
  numbersStats,
  tickerTrust,
  factsTrust,
  insuranceTrust,
  sliderReviews,
  wallReviews,
  singleReviews,
  quizAssess,
  faqHelp,
  branchesContact,
  ctaHelp,
  customSection,
  branchesFooter,
  sitemapFooter,
  invitationFooter,
  mapFooter,
];

export const CATEGORIES: { id: ComponentCategory; label: string }[] = [
  { id: "header", label: "الهيدر" },
  { id: "hero", label: "الواجهة" },
  { id: "about", label: "من نحن والخطوات" },
  { id: "services", label: "الخدمات" },
  { id: "doctors", label: "الأطباء" },
  { id: "offers", label: "الباقات والعروض" },
  { id: "results", label: "قبل وبعد" },
  { id: "media", label: "صور وفيديو" },
  { id: "trust", label: "الأرقام والثقة" },
  { id: "reviews", label: "الآراء" },
  { id: "help", label: "المساعدة والحجز" },
  { id: "custom", label: "تركيب حر" },
  { id: "footer", label: "الفوتر" },
];

export const getSiteComponent = (id: string | null) => SITE_COMPONENTS.find((c) => c.id === id);
