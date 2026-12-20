import { chatBubble } from "./chat/bubble";
import { defineComponent, type ComponentGroup, type SiteComponent } from "./define";
import { floatingButtons } from "./floating/buttons";
import { accountHome } from "./flows/account";
import { authFlow } from "./flows/auth";
import { bookingFlow } from "./flows/booking";
import { branchesFooter } from "./footers/branches";
import { invitationFooter } from "./footers/invitation";
import { mapFooter } from "./footers/map";
import { sitemapFooter } from "./footers/sitemap";
import { directoryHeader } from "./headers/directory";
import { floatingHeader } from "./headers/floating";
import { fullMenuHeader } from "./headers/full-menu";
import { infoBarHeader } from "./headers/info-bar";
import { signHeader } from "./headers/sign";
import { profileAbout } from "./sections/about-profile";
import { quizAssess } from "./sections/assess-quiz";
import { branchesContact } from "./sections/contact-branches";
import { customSection } from "./sections/custom-section";
import { cardsDoctors } from "./sections/doctors-cards";
import { directoryDoctors } from "./sections/doctors-directory";
import { spotlightDoctors } from "./sections/doctors-spotlight";
import { ctaHelp } from "./sections/help-cta";
import { faqHelp } from "./sections/help-faq";
import { caseHero } from "./sections/hero-case";
import { doctorHero } from "./sections/hero-doctor";
import { finderHero } from "./sections/hero-finder";
import { photoHero } from "./sections/hero-photo";
import { splitHero } from "./sections/hero-split";
import { stageHero } from "./sections/hero-stage";
import { videoHero } from "./sections/hero-video";
import { galleryMedia } from "./sections/media-gallery";
import { reelsMedia } from "./sections/media-reels";
import { packagesOffers } from "./sections/offers-packages";
import { ticketsOffers } from "./sections/offers-tickets";
import { doctorRecord } from "./sections/record-doctor";
import { serviceRecord } from "./sections/record-service";
import { casesResults } from "./sections/results-cases";
import { resultsReviews } from "./sections/reviews-results";
import { singleReviews } from "./sections/reviews-single";
import { sliderReviews } from "./sections/reviews-slider";
import { wallReviews } from "./sections/reviews-wall";
import { concernsServices } from "./sections/services-concerns";
import { diagramServices } from "./sections/services-diagram";
import { menuServices } from "./sections/services-menu";
import { panelsServices } from "./sections/services-panels";
import { showcaseServices } from "./sections/services-showcase";
import { tilesServices } from "./sections/services-tiles";
import { numbersStats } from "./sections/stats-numbers";
import { flowSteps } from "./sections/steps-flow";
import { factsTrust } from "./sections/trust-facts";
import { dataList } from "./sections/data-list";
import { letterTrust } from "./sections/trust-letter";
import { stepsTrust } from "./sections/trust-steps";
import { tickerTrust } from "./sections/trust-ticker";

/**
 * Everything a website can be built from: one component for each kind of
 * content, and a variant for each shape it comes in. A new design joins the
 * component whose content it shows; only new content makes a new component.
 */
export const SITE_COMPONENTS: SiteComponent[] = [
  defineComponent({
    id: "header",
    group: "frame",
    name: "الهيدر",
    description: "أعلى كل صفحة: الشعار والقائمة وزر الحجز.",
    designs: [infoBarHeader, floatingHeader, signHeader, fullMenuHeader, directoryHeader],
  }),
  defineComponent({
    id: "footer",
    group: "frame",
    name: "الفوتر",
    description: "آخر كل صفحة: الروابط والفروع وبيانات التواصل.",
    designs: [branchesFooter, sitemapFooter, invitationFooter, mapFooter],
  }),
  defineComponent({
    id: "floating",
    group: "frame",
    name: "أزرار التواصل العائمة",
    description: "واتساب واتصال وغيرها، تبقى على الشاشة أثناء التمرير.",
    designs: [floatingButtons],
  }),
  defineComponent({
    id: "chat",
    group: "frame",
    name: "فقاعة المحادثة",
    description: "المساعد الذكي للعيادة، من أي صفحة.",
    designs: [chatBubble],
  }),
  defineComponent({
    id: "hero",
    group: "intro",
    name: "الواجهة",
    description: "أول ما يراه الزائر في الصفحة.",
    designs: [stageHero, caseHero, videoHero, finderHero, photoHero, splitHero, doctorHero],
  }),
  defineComponent({
    id: "about",
    group: "intro",
    name: "من نحن",
    description: "الطبيب أو العيادة، بكلامهم.",
    designs: [profileAbout, letterTrust],
  }),
  defineComponent({
    id: "steps",
    group: "intro",
    name: "الخطوات والقصة",
    description: "ما يحدث بالترتيب: الزيارة، مراحل العلاج، أو قصة العيادة.",
    designs: [flowSteps, stepsTrust],
  }),
  defineComponent({
    id: "numbers",
    group: "intro",
    name: "الأرقام",
    description: "سنوات وفروع ومرضى، بأرقام تعدّ تصاعديًا.",
    designs: [numbersStats, factsTrust],
  }),
  defineComponent({
    id: "gallery",
    group: "intro",
    name: "معرض الصور",
    description: "صور العيادة والمرضى.",
    designs: [galleryMedia],
  }),
  defineComponent({
    id: "reels",
    group: "intro",
    name: "الفيديوهات",
    description: "فيديوهات قصيرة طولية.",
    designs: [reelsMedia],
  }),
  defineComponent({
    id: "services",
    group: "care",
    name: "الخدمات",
    description: "ما تقدمه العيادة: بالتخصص، أو بالخدمة، أو على رسم.",
    designs: [
      showcaseServices,
      panelsServices,
      tilesServices,
      menuServices,
      diagramServices,
      concernsServices,
    ],
  }),
  defineComponent({
    id: "doctors",
    group: "care",
    name: "الأطباء",
    description: "الفريق وأقرب موعد لكل طبيب.",
    designs: [cardsDoctors, directoryDoctors, spotlightDoctors],
  }),
  defineComponent({
    id: "service-details",
    group: "care",
    name: "تفاصيل الخدمة",
    description: "الخدمة التي فُتحت صفحتها: وصفها وسعرها والتحضير لها.",
    only: "service",
    designs: [serviceRecord],
  }),
  defineComponent({
    id: "doctor-details",
    group: "care",
    name: "صفحة الطبيب",
    description: "الطبيب الذي فُتحت صفحته: نبذته وخبرته وأقرب موعد.",
    only: "doctor",
    designs: [doctorRecord],
  }),
  defineComponent({
    id: "packages",
    group: "care",
    name: "الباقات",
    description: "جلسات محددة بسعر واحد.",
    designs: [packagesOffers],
  }),
  defineComponent({
    id: "offers",
    group: "care",
    name: "العروض",
    description: "خصومات بوقت محدد.",
    designs: [ticketsOffers],
  }),
  defineComponent({
    id: "results",
    group: "care",
    name: "قبل وبعد",
    description: "حالات حقيقية وافق أصحابها على نشرها.",
    designs: [casesResults, resultsReviews],
  }),
  defineComponent({
    id: "reviews",
    group: "trust",
    name: "الآراء",
    description: "كلام المرضى ومصدره.",
    designs: [sliderReviews, singleReviews, wallReviews],
  }),
  defineComponent({
    id: "data",
    group: "trust",
    name: "قائمة بيانات",
    description: "أي قائمة بصورها: شركات التأمين، الأجهزة، الشهادات، الشركاء.",
    designs: [dataList],
  }),
  defineComponent({
    id: "ticker",
    group: "trust",
    name: "شريط كلام متحرك",
    description: "عبارات قصيرة تمر بعرض الشاشة.",
    designs: [tickerTrust],
  }),
  defineComponent({
    id: "faq",
    group: "trust",
    name: "الأسئلة الشائعة",
    description: "أسئلة تُفتح واحدًا بعد الآخر.",
    designs: [faqHelp],
  }),
  defineComponent({
    id: "quiz",
    group: "trust",
    name: "تقييم يقترح الخدمة",
    description: "أسئلة قصيرة تنتهي بخدمة وطبيب.",
    designs: [quizAssess],
  }),
  defineComponent({
    id: "contact",
    group: "trust",
    name: "الفروع والمواعيد",
    description: "العنوان والخريطة ومواعيد العمل.",
    designs: [branchesContact],
  }),
  defineComponent({
    id: "cta",
    group: "trust",
    name: "بطاقة حجز",
    description: "جملة واحدة وزر حجز.",
    designs: [ctaHelp],
  }),
  defineComponent({
    id: "booking",
    group: "flows",
    name: "حجز موعد",
    description: "خطوات الحجز كاملة، من بيانات العيادة الحقيقية دائمًا.",
    designs: [bookingFlow],
  }),
  defineComponent({
    id: "account",
    group: "flows",
    name: "شاشات الحساب",
    description: "الدخول، وحساب جديد، وكود التأكيد، ونسيان كلمة المرور وتغييرها.",
    designs: [authFlow],
  }),
  defineComponent({
    id: "my-account",
    group: "flows",
    name: "حساب المريض",
    description: "مواعيده وزياراته وسجله العلاجي وباقاته بعد الدخول.",
    designs: [accountHome],
  }),
  defineComponent({
    id: "custom",
    group: "custom",
    name: "قسم من تركيبك",
    description: "اجمع نصوصًا وصورًا وأزرارًا ومكونات جاهزة في قسم واحد.",
    designs: [customSection],
  }),
];

export const GROUPS: { id: ComponentGroup; label: string }[] = [
  { id: "frame", label: "ثابت في كل الصفحات" },
  { id: "intro", label: "التعريف بالعيادة" },
  { id: "care", label: "الخدمات والأطباء" },
  { id: "trust", label: "الثقة والمساعدة" },
  { id: "flows", label: "الحجز والحساب" },
  { id: "custom", label: "تركيب حر" },
];

export const getSiteComponent = (id: string | null) => SITE_COMPONENTS.find((c) => c.id === id);
