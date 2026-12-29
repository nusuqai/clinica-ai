/**
 * LOCAL DEMO ONLY: turns the demo clinic (slug "demo") into a medical center
 * whose branches each work as a separate clinic: their own doctors, services,
 * packages, hours and phones. Used to demo branch routing (reception agent →
 * branch agents). AI agents are not created here; set them up on the platform.
 *
 * Re-runnable: it wipes the demo clinic's catalogue (doctors, services,
 * packages, categories, specialties, extra branches) and builds it again.
 * Refuses to run unless DATABASE_URL points at the local database.
 *
 *   npx dotenv -e .env.local -- node scripts/run-ts.cjs scripts/seed-demo-medical-center.ts
 */
import {
  AvailabilityMode,
  CreditType,
  DayOfWeek,
  DoctorSex,
  DoctorTitle,
  PhoneType,
  PricingType,
  PrismaClient,
  ServiceKind,
} from "@prisma/client";
import { generateSlotsForRule } from "@/server/services/doctors";

const prisma = new PrismaClient();
const CLINIC_ID = "00000000-0000-0000-0000-000000000001";
const ALL_DAYS = Object.values(DayOfWeek);

type ServiceSeed = {
  name: string;
  kind: ServiceKind;
  pricingType: PricingType;
  price?: number;
  priceMin?: number;
  priceMax?: number;
  unitLabel?: string;
  durationMin: number;
  description: string;
  prepInstructions?: string;
};
type DoctorSeed = {
  fullName: string;
  title: DoctorTitle;
  sex: DoctorSex;
  years: number;
  qualifications: string;
  expertise: string;
  bio: string;
  acceptsChildren?: boolean;
  /** Days and hours this doctor works at the branch. */
  days: DayOfWeek[];
  start: string;
  end: string;
  /** Indexes into the branch's services. */
  services: number[];
};
type PackageSeed = {
  name: string;
  description: string;
  terms: string;
  price: number;
  validityDays: number;
  /** Index into the branch's services, and how many sessions. */
  service: number;
  sessions: number;
};
type BranchSeed = {
  name: string;
  isMain: boolean;
  specialty: string;
  category: string;
  floor: string;
  landline: string;
  mobile: string;
  /** Daily open/close; Friday closed. */
  open: string;
  close: string;
  services: ServiceSeed[];
  doctors: DoctorSeed[];
  packages: PackageSeed[];
};

const BUILDING = "مبنى مركز الشفاء الطبي، شارع التسعين الشمالي، التجمع الخامس، القاهرة الجديدة";

const BRANCHES: BranchSeed[] = [
  {
    name: "عيادة سمايل لطب الأسنان",
    isMain: true,
    specialty: "طب الأسنان",
    category: "طب الأسنان",
    floor: "الدور الأول",
    landline: "0225000101",
    mobile: "01000000101",
    open: "12:00",
    close: "22:00",
    services: [
      {
        name: "كشف أسنان",
        kind: ServiceKind.CONSULTATION,
        pricingType: PricingType.FIXED,
        price: 300,
        durationMin: 20,
        description: "فحص شامل للفم والأسنان مع خطة علاج مكتوبة.",
      },
      {
        name: "تنظيف وتلميع الأسنان",
        kind: ServiceKind.PROCEDURE,
        pricingType: PricingType.FIXED,
        price: 700,
        durationMin: 45,
        description: "إزالة الجير والتصبغات وتلميع الأسنان بالكامل.",
      },
      {
        name: "حشو تجميلي",
        kind: ServiceKind.PROCEDURE,
        pricingType: PricingType.PER_UNIT,
        price: 900,
        unitLabel: "سن",
        durationMin: 40,
        description: "حشو بلون السن (كومبوزيت) لكل سن.",
      },
      {
        name: "علاج عصب",
        kind: ServiceKind.PROCEDURE,
        pricingType: PricingType.STARTING_FROM,
        price: 2500,
        durationMin: 60,
        description: "علاج جذور السن على جلسة أو جلستين حسب الحالة.",
        prepInstructions: "تناول وجبة خفيفة قبل الموعد، وأحضر أي أشعة سابقة.",
      },
      {
        name: "تبييض الأسنان بالليزر",
        kind: ServiceKind.SESSION,
        pricingType: PricingType.FIXED,
        price: 4500,
        durationMin: 60,
        description: "جلسة تبييض بالليزر في العيادة.",
        prepInstructions: "تجنب القهوة والشاي والمشروبات الملونة 48 ساعة بعد الجلسة.",
      },
      {
        name: "تقويم الأسنان",
        kind: ServiceKind.CONSULTATION,
        pricingType: PricingType.TIERED,
        priceMin: 18000,
        priceMax: 45000,
        durationMin: 30,
        description: "استشارة تقويم وتحديد نوع التقويم المناسب (معدني، شفاف، خفي).",
      },
      {
        name: "زراعة سن",
        kind: ServiceKind.PROCEDURE,
        pricingType: PricingType.STARTING_FROM,
        price: 15000,
        durationMin: 90,
        description: "زراعة سن واحد شاملة الدعامة، والتركيبة تُحسب منفصلة.",
      },
    ],
    doctors: [
      {
        fullName: "د. أحمد سامي",
        title: DoctorTitle.CONSULTANT,
        sex: DoctorSex.MALE,
        years: 15,
        qualifications: "دكتوراه جراحة الفم والأسنان - جامعة القاهرة",
        expertise: "زراعة الأسنان، علاج العصب",
        bio: "استشاري زراعة الأسنان بخبرة 15 عامًا.",
        days: [DayOfWeek.SAT, DayOfWeek.MON, DayOfWeek.WED],
        start: "16:00",
        end: "21:00",
        services: [0, 3, 6],
      },
      {
        fullName: "د. منة الله حسن",
        title: DoctorTitle.SPECIALIST,
        sex: DoctorSex.FEMALE,
        years: 8,
        qualifications: "ماجستير تقويم الأسنان - جامعة عين شمس",
        expertise: "تقويم الأسنان للكبار والأطفال",
        bio: "أخصائية تقويم الأسنان والتقويم الشفاف.",
        acceptsChildren: true,
        days: [DayOfWeek.SUN, DayOfWeek.TUE, DayOfWeek.THU],
        start: "14:00",
        end: "20:00",
        services: [0, 5],
      },
      {
        fullName: "د. كريم فؤاد",
        title: DoctorTitle.SPECIALIST,
        sex: DoctorSex.MALE,
        years: 6,
        qualifications: "ماجستير طب الأسنان التجميلي",
        expertise: "تجميل الأسنان، التبييض، الحشوات",
        bio: "أخصائي تجميل الأسنان وابتسامة هوليوود.",
        days: [DayOfWeek.SAT, DayOfWeek.SUN, DayOfWeek.TUE, DayOfWeek.THU],
        start: "12:00",
        end: "18:00",
        services: [0, 1, 2, 4],
      },
    ],
    packages: [
      {
        name: "باقة تنظيف الأسنان السنوية",
        description: "جلستا تنظيف وتلميع خلال السنة.",
        terms: "صالحة لمدة سنة، غير قابلة للاسترداد بعد أول جلسة.",
        price: 1200,
        validityDays: 365,
        service: 1,
        sessions: 2,
      },
      {
        name: "باقة التبييض المزدوج",
        description: "جلستا تبييض بالليزر.",
        terms: "يجب أن تكون الجلستان خلال 3 أشهر.",
        price: 8000,
        validityDays: 90,
        service: 4,
        sessions: 2,
      },
    ],
  },
  {
    name: "عيادة جلو للجلدية والتجميل",
    isMain: false,
    specialty: "الجلدية والتجميل",
    category: "الجلدية والتجميل",
    floor: "الدور الثاني",
    landline: "0225000202",
    mobile: "01000000202",
    open: "11:00",
    close: "21:00",
    services: [
      {
        name: "كشف جلدية",
        kind: ServiceKind.CONSULTATION,
        pricingType: PricingType.FIXED,
        price: 400,
        durationMin: 20,
        description: "كشف لأمراض الجلد والشعر والأظافر.",
      },
      {
        name: "جلسة ليزر إزالة الشعر",
        kind: ServiceKind.SESSION,
        pricingType: PricingType.STARTING_FROM,
        price: 1200,
        durationMin: 45,
        description: "ليزر ديود لإزالة الشعر، السعر حسب المنطقة.",
        prepInstructions: "حلاقة المنطقة قبل الجلسة بيوم، وتجنب الشمس أسبوعًا.",
      },
      {
        name: "تنظيف بشرة عميق",
        kind: ServiceKind.SESSION,
        pricingType: PricingType.FIXED,
        price: 800,
        durationMin: 60,
        description: "تنظيف عميق مع تقشير وماسك مناسب لنوع البشرة.",
      },
      {
        name: "حقن بوتوكس",
        kind: ServiceKind.PROCEDURE,
        pricingType: PricingType.PER_UNIT,
        price: 120,
        unitLabel: "وحدة",
        durationMin: 30,
        description: "بوتوكس لتجاعيد الجبهة وحول العين، السعر لكل وحدة.",
      },
      {
        name: "فيلر",
        kind: ServiceKind.PROCEDURE,
        pricingType: PricingType.PER_UNIT,
        price: 4500,
        unitLabel: "مل",
        durationMin: 40,
        description: "فيلر للشفايف والخدود وخط الفك، السعر لكل مل.",
      },
      {
        name: "بلازما للشعر",
        kind: ServiceKind.SESSION,
        pricingType: PricingType.FIXED,
        price: 1500,
        durationMin: 40,
        description: "جلسة بلازما (PRP) لعلاج تساقط الشعر.",
      },
    ],
    doctors: [
      {
        fullName: "د. سارة عادل",
        title: DoctorTitle.CONSULTANT,
        sex: DoctorSex.FEMALE,
        years: 12,
        qualifications: "دكتوراه الأمراض الجلدية - جامعة القاهرة",
        expertise: "البوتوكس والفيلر، علاج حب الشباب",
        bio: "استشارية الجلدية والتجميل.",
        days: [DayOfWeek.SAT, DayOfWeek.MON, DayOfWeek.WED],
        start: "13:00",
        end: "19:00",
        services: [0, 3, 4],
      },
      {
        fullName: "د. ياسمين خالد",
        title: DoctorTitle.SPECIALIST,
        sex: DoctorSex.FEMALE,
        years: 7,
        qualifications: "ماجستير الجلدية والليزر",
        expertise: "الليزر، نضارة البشرة",
        bio: "أخصائية الليزر والعناية بالبشرة.",
        days: [DayOfWeek.SUN, DayOfWeek.TUE, DayOfWeek.THU, DayOfWeek.SAT],
        start: "11:00",
        end: "17:00",
        services: [0, 1, 2],
      },
      {
        fullName: "د. عمرو نبيل",
        title: DoctorTitle.SPECIALIST,
        sex: DoctorSex.MALE,
        years: 9,
        qualifications: "ماجستير الجلدية - جامعة الأزهر",
        expertise: "تساقط الشعر، الصدفية",
        bio: "أخصائي أمراض الشعر وفروة الرأس.",
        days: [DayOfWeek.MON, DayOfWeek.WED],
        start: "17:00",
        end: "21:00",
        services: [0, 5],
      },
    ],
    packages: [
      {
        name: "باقة ليزر 6 جلسات",
        description: "6 جلسات ليزر إزالة الشعر لمنطقة واحدة.",
        terms: "صالحة 8 أشهر، بين كل جلسة والتالية 4 إلى 6 أسابيع.",
        price: 6000,
        validityDays: 240,
        service: 1,
        sessions: 6,
      },
      {
        name: "باقة نضارة البشرة",
        description: "4 جلسات تنظيف بشرة عميق.",
        terms: "صالحة 4 أشهر.",
        price: 2800,
        validityDays: 120,
        service: 2,
        sessions: 4,
      },
    ],
  },
  {
    name: "عيادة براعم لطب الأطفال",
    isMain: false,
    specialty: "طب الأطفال",
    category: "طب الأطفال",
    floor: "الدور الثالث",
    landline: "0225000303",
    mobile: "01000000303",
    open: "10:00",
    close: "22:00",
    services: [
      {
        name: "كشف أطفال",
        kind: ServiceKind.CONSULTATION,
        pricingType: PricingType.FIXED,
        price: 350,
        durationMin: 20,
        description: "كشف أطفال من حديثي الولادة حتى 16 سنة.",
      },
      {
        name: "استشارة أطفال (متابعة)",
        kind: ServiceKind.FOLLOW_UP,
        pricingType: PricingType.FIXED,
        price: 150,
        durationMin: 15,
        description: "متابعة خلال 14 يومًا من الكشف.",
      },
      {
        name: "متابعة نمو وتطور",
        kind: ServiceKind.CONSULTATION,
        pricingType: PricingType.FIXED,
        price: 400,
        durationMin: 30,
        description: "قياس الطول والوزن ومحيط الرأس وتقييم التطور.",
      },
      {
        name: "تطعيمات",
        kind: ServiceKind.PROCEDURE,
        pricingType: PricingType.STARTING_FROM,
        price: 250,
        durationMin: 15,
        description: "التطعيمات الإضافية خارج الجدول الحكومي، السعر حسب نوع التطعيم.",
        prepInstructions: "أحضر كارت التطعيمات.",
      },
      {
        name: "جلسة تخاطب",
        kind: ServiceKind.SESSION,
        pricingType: PricingType.FIXED,
        price: 500,
        durationMin: 45,
        description: "جلسة تنمية مهارات التخاطب واللغة.",
      },
    ],
    doctors: [
      {
        fullName: "د. هبة مصطفى",
        title: DoctorTitle.CONSULTANT,
        sex: DoctorSex.FEMALE,
        years: 18,
        qualifications: "دكتوراه طب الأطفال - جامعة عين شمس",
        expertise: "حديثو الولادة، الحساسية عند الأطفال",
        bio: "استشارية طب الأطفال وحديثي الولادة.",
        acceptsChildren: true,
        days: [DayOfWeek.SAT, DayOfWeek.SUN, DayOfWeek.TUE, DayOfWeek.THU],
        start: "17:00",
        end: "22:00",
        services: [0, 1, 2, 3],
      },
      {
        fullName: "د. محمود رشاد",
        title: DoctorTitle.SPECIALIST,
        sex: DoctorSex.MALE,
        years: 10,
        qualifications: "ماجستير طب الأطفال - جامعة القاهرة",
        expertise: "تغذية الأطفال، النمو",
        bio: "أخصائي طب الأطفال والتغذية.",
        acceptsChildren: true,
        days: [DayOfWeek.MON, DayOfWeek.WED, DayOfWeek.SAT],
        start: "10:00",
        end: "15:00",
        services: [0, 1, 2, 3],
      },
      {
        fullName: "أ. نورهان سمير",
        title: DoctorTitle.SPECIALIST_THERAPIST,
        sex: DoctorSex.FEMALE,
        years: 6,
        qualifications: "دبلومة التخاطب - جامعة عين شمس",
        expertise: "تأخر الكلام، التأتأة",
        bio: "أخصائية تخاطب وتنمية مهارات.",
        acceptsChildren: true,
        days: [DayOfWeek.SUN, DayOfWeek.TUE, DayOfWeek.THU],
        start: "10:00",
        end: "16:00",
        services: [4],
      },
    ],
    packages: [
      {
        name: "باقة متابعة الطفل",
        description: "4 زيارات متابعة نمو وتطور خلال السنة الأولى.",
        terms: "صالحة سنة من أول زيارة.",
        price: 1400,
        validityDays: 365,
        service: 2,
        sessions: 4,
      },
      {
        name: "باقة تخاطب 8 جلسات",
        description: "8 جلسات تخاطب.",
        terms: "صالحة 3 أشهر، جلستان أسبوعيًا كحد أقصى.",
        price: 3600,
        validityDays: 90,
        service: 4,
        sessions: 8,
      },
    ],
  },
  {
    name: "عيادة حركة للعظام والعلاج الطبيعي",
    isMain: false,
    specialty: "العظام والعلاج الطبيعي",
    category: "العظام والعلاج الطبيعي",
    floor: "الدور الرابع",
    landline: "0225000404",
    mobile: "01000000404",
    open: "12:00",
    close: "22:00",
    services: [
      {
        name: "كشف عظام",
        kind: ServiceKind.CONSULTATION,
        pricingType: PricingType.FIXED,
        price: 450,
        durationMin: 20,
        description: "كشف عظام ومفاصل وعمود فقري.",
      },
      {
        name: "جلسة علاج طبيعي",
        kind: ServiceKind.SESSION,
        pricingType: PricingType.FIXED,
        price: 350,
        durationMin: 45,
        description: "جلسة علاج طبيعي بالأجهزة والتمرينات.",
      },
      {
        name: "حقن مفصل الركبة",
        kind: ServiceKind.PROCEDURE,
        pricingType: PricingType.STARTING_FROM,
        price: 1500,
        durationMin: 30,
        description: "حقن الركبة (هيالورونيك أو بلازما) حسب الحالة.",
      },
      {
        name: "تقييم إصابات الملاعب",
        kind: ServiceKind.CONSULTATION,
        pricingType: PricingType.FIXED,
        price: 600,
        durationMin: 30,
        description: "تقييم إصابات الرياضيين ووضع خطة تأهيل.",
      },
      {
        name: "قياس كثافة العظام",
        kind: ServiceKind.TEST,
        pricingType: PricingType.FIXED,
        price: 700,
        durationMin: 20,
        description: "فحص هشاشة العظام (DEXA).",
      },
    ],
    doctors: [
      {
        fullName: "د. طارق الشريف",
        title: DoctorTitle.CONSULTANT,
        sex: DoctorSex.MALE,
        years: 20,
        qualifications: "دكتوراه جراحة العظام - جامعة القاهرة",
        expertise: "خشونة المفاصل، العمود الفقري",
        bio: "استشاري جراحة العظام والمفاصل.",
        days: [DayOfWeek.SUN, DayOfWeek.TUE, DayOfWeek.THU],
        start: "18:00",
        end: "22:00",
        services: [0, 2, 4],
      },
      {
        fullName: "د. رانيا فتحي",
        title: DoctorTitle.SPECIALIST,
        sex: DoctorSex.FEMALE,
        years: 8,
        qualifications: "ماجستير الطب الرياضي",
        expertise: "إصابات الملاعب، الأربطة",
        bio: "أخصائية الطب الرياضي والإصابات.",
        days: [DayOfWeek.SAT, DayOfWeek.MON, DayOfWeek.WED],
        start: "14:00",
        end: "19:00",
        services: [0, 3],
      },
      {
        fullName: "أ. مصطفى جمال",
        title: DoctorTitle.SPECIALIST_THERAPIST,
        sex: DoctorSex.MALE,
        years: 7,
        qualifications: "بكالوريوس العلاج الطبيعي - جامعة القاهرة",
        expertise: "تأهيل ما بعد الجراحة، آلام الظهر",
        bio: "أخصائي علاج طبيعي وتأهيل.",
        days: [
          DayOfWeek.SAT,
          DayOfWeek.SUN,
          DayOfWeek.MON,
          DayOfWeek.TUE,
          DayOfWeek.WED,
          DayOfWeek.THU,
        ],
        start: "12:00",
        end: "18:00",
        services: [1],
      },
    ],
    packages: [
      {
        name: "باقة علاج طبيعي 10 جلسات",
        description: "10 جلسات علاج طبيعي.",
        terms: "صالحة شهرين.",
        price: 3000,
        validityDays: 60,
        service: 1,
        sessions: 10,
      },
      {
        name: "باقة تأهيل إصابة رياضية",
        description: "12 جلسة علاج طبيعي بعد تقييم الإصابة.",
        terms: "صالحة 3 أشهر.",
        price: 3500,
        validityDays: 90,
        service: 1,
        sessions: 12,
      },
    ],
  },
];

async function wipeCatalogue() {
  const c = { clinicId: CLINIC_ID };
  if ((await prisma.appointment.count({ where: c })) > 0) {
    throw new Error("The demo clinic already has appointments; not wiping it. Remove them first.");
  }
  await prisma.slot.deleteMany({ where: c });
  await prisma.availabilityRule.deleteMany({ where: c });
  await prisma.package.deleteMany({ where: c });
  await prisma.service.deleteMany({ where: c });
  await prisma.category.deleteMany({ where: c });
  await prisma.doctor.deleteMany({ where: c });
  await prisma.specialty.deleteMany({ where: c });
  await prisma.branchHours.deleteMany({ where: c });
  await prisma.branchPhone.deleteMany({ where: c });
}

async function main() {
  const url = process.env.DATABASE_URL ?? "";
  if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error("Refusing: DATABASE_URL is not local.");

  const clinic = await prisma.clinic.findUnique({
    where: { id: CLINIC_ID },
    include: { branches: { orderBy: { createdAt: "asc" } } },
  });
  if (!clinic || clinic.slug !== "demo") throw new Error("Demo clinic not found.");

  await wipeCatalogue();

  await prisma.clinic.update({
    where: { id: CLINIC_ID },
    data: {
      name: "مركز الشفاء الطبي",
      description:
        "مركز طبي متكامل في التجمع الخامس يضم أربع عيادات متخصصة في مبنى واحد: الأسنان، الجلدية والتجميل، الأطفال، والعظام والعلاج الطبيعي.",
    },
  });
  await prisma.clinicAiProfile.upsert({
    where: { clinicId: CLINIC_ID },
    create: {
      clinicId: CLINIC_ID,
      about:
        "مركز الشفاء الطبي: أربع عيادات متخصصة في مبنى واحد بالتجمع الخامس. كل عيادة لها أطباؤها وخدماتها ومواعيدها وأرقامها. يوجد جراج مجاني للمرضى أسفل المبنى.",
    },
    update: {},
  });
  // AI on, with units to test with.
  await prisma.clinicAiCredit.update({
    where: { clinicId: CLINIC_ID },
    data: { aiEnabled: true, unitBalance: 5000 },
  });

  // Branches: reuse the existing main branch for the first clinic, then the
  // others (by position); extra old branches are deactivated.
  const existing = clinic.branches;
  const branchIds: string[] = [];
  for (const [i, b] of BRANCHES.entries()) {
    const data = {
      name: b.name,
      isMain: b.isMain,
      isActive: true,
      address: `${b.floor}، ${BUILDING}`,
      hasParking: true,
      parkingInfo: "جراج مجاني للمرضى أسفل المبنى",
      nearestLandmark: "بجوار كايرو فستيفال سيتي",
      directions: `ادخل المبنى من البوابة الرئيسية واصعد إلى ${b.floor}.`,
    };
    const row = existing[i]
      ? await prisma.branch.update({ where: { id: existing[i].id }, data })
      : await prisma.branch.create({ data: { ...data, clinicId: CLINIC_ID } });
    branchIds.push(row.id);
  }
  for (const extra of existing.slice(BRANCHES.length)) {
    await prisma.branch.update({
      where: { id: extra.id },
      data: { isActive: false, isMain: false },
    });
  }

  let slotCount = 0;
  for (const [i, b] of BRANCHES.entries()) {
    const branchId = branchIds[i];
    await prisma.branchHours.createMany({
      data: ALL_DAYS.map((day) => ({
        branchId,
        clinicId: CLINIC_ID,
        dayOfWeek: day,
        isClosed: day === DayOfWeek.FRI,
        openTime: day === DayOfWeek.FRI ? null : b.open,
        closeTime: day === DayOfWeek.FRI ? null : b.close,
      })),
    });
    await prisma.branchPhone.createMany({
      data: [
        {
          branchId,
          clinicId: CLINIC_ID,
          type: PhoneType.LANDLINE,
          number: b.landline,
          label: "استقبال",
          isPrimary: true,
        },
        {
          branchId,
          clinicId: CLINIC_ID,
          type: PhoneType.WHATSAPP,
          number: b.mobile,
          label: "واتساب",
        },
      ],
    });

    const specialty = await prisma.specialty.create({
      data: { clinicId: CLINIC_ID, name: b.specialty },
    });
    const category = await prisma.category.create({
      data: { clinicId: CLINIC_ID, name: b.category, sortOrder: i },
    });

    const serviceIds: string[] = [];
    for (const [s, sv] of b.services.entries()) {
      const row = await prisma.service.create({
        data: {
          clinicId: CLINIC_ID,
          categoryId: category.id,
          name: sv.name,
          description: sv.description,
          prepInstructions: sv.prepInstructions ?? null,
          kind: sv.kind,
          pricingType: sv.pricingType,
          price: sv.price ?? null,
          priceMin: sv.priceMin ?? null,
          priceMax: sv.priceMax ?? null,
          unitLabel: sv.unitLabel ?? null,
          minQuantity: sv.unitLabel ? 1 : null,
          durationMin: sv.durationMin,
          allBranches: false,
          sortOrder: s,
          branches: { create: { branchId } },
        },
      });
      serviceIds.push(row.id);
    }

    for (const d of b.doctors) {
      const doctor = await prisma.doctor.create({
        data: {
          clinicId: CLINIC_ID,
          specialtyId: specialty.id,
          fullName: d.fullName,
          title: d.title,
          sex: d.sex,
          qualifications: d.qualifications,
          expertiseAreas: d.expertise,
          bio: d.bio,
          yearsOfExperience: d.years,
          acceptsChildren: d.acceptsChildren ?? false,
          branches: { create: { branchId, clinicId: CLINIC_ID } },
          services: { create: d.services.map((s) => ({ serviceId: serviceIds[s] })) },
        },
      });
      for (const day of d.days) {
        const rule = await prisma.availabilityRule.create({
          data: {
            doctorId: doctor.id,
            clinicId: CLINIC_ID,
            branchId,
            dayOfWeek: day,
            startTime: d.start,
            endTime: d.end,
            slotDurationMin: 30,
            mode: AvailabilityMode.SLOT_BASED,
          },
        });
        const res = await generateSlotsForRule(rule.id, 30, CLINIC_ID);
        if (!res.ok) throw new Error(res.error);
        slotCount += res.data.count;
      }
    }

    for (const [p, pk] of b.packages.entries()) {
      await prisma.package.create({
        data: {
          clinicId: CLINIC_ID,
          categoryId: category.id,
          name: pk.name,
          description: pk.description,
          terms: pk.terms,
          price: pk.price,
          validityDays: pk.validityDays,
          allBranches: false,
          sortOrder: p,
          branches: { create: { branchId } },
          items: {
            create: {
              creditType: CreditType.SESSIONS,
              quantity: pk.sessions,
              services: { create: { serviceId: serviceIds[pk.service] } },
            },
          },
        },
      });
    }
  }

  const counts = await prisma.clinic.findUnique({
    where: { id: CLINIC_ID },
    select: {
      _count: {
        select: { branches: true, doctors: true, services: true, packages: true, slot: true },
      },
    },
  });
  console.log("Demo medical center ready:", counts?._count, "new slots:", slotCount);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
