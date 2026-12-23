/**
 * Dummy catalog (categories, services, packages, offers, templates). TEMPORARY — see
 * apis/mocks/router.ts. Built from the shared seed so ids and names match every
 * other feature; arrays are mutable so mock mutations show after a refetch.
 */
import { ID, Money, OfferStatus, PricingType, ServiceKind } from '@/apis/@types/common';
import {
  CatalogBranchPrice,
  CatalogTemplate,
  CatalogTemplateService,
  Category,
  Offer,
  OfferTarget,
  Package,
  PackageItem,
  Service,
  ServiceProvider,
  ServiceTier,
} from '@/apis/services/catalog/types';
import { BRANCHES, CATEGORIES, DOCTORS, PACKAGES, SERVICES, findBranch } from '../seed';
import { day } from '../utils';

// ------------------------------------------------------------------ helpers

export const branchPrice = (branchId: ID, price: Money | null = null): CatalogBranchPrice => ({
  branchId,
  branchName: findBranch(branchId).name,
  price,
});

export const doctorName = (doctorId: ID) => DOCTORS.find((d) => d.id === doctorId)?.fullName ?? '';

// --------------------------------------------------------------- categories

export interface MockCategory {
  id: ID;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export const categories: MockCategory[] = CATEGORIES.map((c) => ({ ...c }));

export const categoryName = (id: ID | null) => categories.find((c) => c.id === id)?.name ?? '';

// ----------------------------------------------------------------- services

interface ServiceExtra {
  description?: string | null;
  prepInstructions?: string | null;
  agentNotes?: string | null;
  pricingType?: PricingType;
  price?: Money | null;
  unitLabel?: string | null;
  minQuantity?: number | null;
  priceMin?: Money | null;
  priceMax?: Money | null;
  bookable?: boolean;
  operationChecklist?: string[];
  postOpInstructions?: string | null;
  preCheckServiceId?: ID | null;
  preCheckFeeDeducted?: boolean;
  branches?: CatalogBranchPrice[];
  tiers?: ServiceTier[];
  providerOverrides?: Record<ID, { price: Money | null; durationMin: number | null }>;
  hasBookings?: boolean;
}

const SERVICE_EXTRAS: Record<ID, ServiceExtra> = {
  'svc-1': {
    description: 'كشف شامل على الأسنان واللثة مع خطة علاج مكتوبة.',
    agentNotes: 'قيمة الكشف تُخصم لو المريض بدأ العلاج في نفس الأسبوع.',
    providerOverrides: { 'doc-1': { price: '400', durationMin: 30 } },
  },
  'svc-2': {
    description: 'إزالة الجير وتلميع الأسنان بالموجات فوق الصوتية.',
    prepInstructions: 'يفضّل عدم الأكل قبل الجلسة بساعة.',
    branches: [branchPrice('br-1'), branchPrice('br-2', '550')],
  },
  'svc-3': {
    description: 'علاج عصب كامل مع الحشو النهائي، على جلسة أو جلستين.',
    pricingType: 'STARTING_FROM',
    price: null,
    priceMin: '1800',
    priceMax: '3200',
    agentNotes: 'السعر النهائي يتحدد بعد الأشعة وعدد القنوات.',
    preCheckServiceId: 'svc-1',
    preCheckFeeDeducted: true,
  },
  'svc-4': {
    description: 'تبييض بالليزر في جلسة واحدة حتى 8 درجات.',
    prepInstructions: 'تجنّب الشاي والقهوة 48 ساعة بعد الجلسة.',
    branches: [branchPrice('br-1', '2800'), branchPrice('br-3')],
  },
  'svc-5': {
    description: 'زراعة سن واحد بغرسة سويسرية مع التركيبة المؤقتة.',
    pricingType: 'STARTING_FROM',
    price: null,
    priceMin: '12000',
    priceMax: null,
    prepInstructions: 'أشعة مقطعية حديثة (أقل من 3 شهور) وصورة دم كاملة.',
    agentNotes: 'لا تؤكد ميعاد العملية قبل موافقة الطبيب على الأشعة.',
    operationChecklist: [
      'أشعة مقطعية للفك',
      'صورة دم كاملة وسيولة',
      'إقرار موافقة موقّع',
      'إيقاف الأسبرين قبلها بـ 5 أيام',
    ],
    postOpInstructions:
      'كمادات ثلج أول 24 ساعة، أكل طري وبارد 3 أيام، والمضاد الحيوي في مواعيده. المتابعة بعد أسبوع.',
    preCheckServiceId: 'svc-1',
    preCheckFeeDeducted: true,
  },
  'svc-6': {
    description: 'كشف جلدية وتشخيص مع روشتة.',
    providerOverrides: { 'doc-2': { price: null, durationMin: 15 } },
  },
  'svc-7': {
    description: 'ليزر ألكسندرايت لإزالة الشعر لمنطقة واحدة.',
    pricingType: 'TIERED',
    price: null,
    prepInstructions: 'حلاقة المنطقة قبل الجلسة بيوم وتجنّب الشمس أسبوع.',
    tiers: [
      { minQty: 1, maxQty: 1, price: '900' },
      { minQty: 2, maxQty: 3, price: '1600' },
      { minQty: 4, maxQty: null, price: '2800' },
    ],
    agentNotes: 'السعر حسب عدد المناطق في نفس الجلسة.',
    providerOverrides: { 'doc-5': { price: null, durationMin: 60 } },
  },
  'svc-8': {
    description: 'تقشير بارد لتوحيد اللون وعلاج آثار الحبوب.',
    branches: [branchPrice('br-2'), branchPrice('br-3', '1400')],
  },
  'svc-9': {
    description: 'بوتوكس أمريكي لتجاعيد الجبهة وحول العين.',
    pricingType: 'PER_UNIT',
    price: '120',
    unitLabel: 'وحدة',
    minQuantity: 20,
    agentNotes: 'الحد الأدنى 20 وحدة. الطبيب يحدد العدد النهائي في الجلسة.',
  },
  'svc-10': {
    description: 'جلسة علاج طبيعي بالأجهزة والتمارين التأهيلية.',
    preCheckServiceId: 'svc-11',
    preCheckFeeDeducted: false,
  },
  'svc-11': {
    description: 'تقييم الإصابة ووضع برنامج العلاج.',
    pricingType: 'FREE',
    price: null,
    agentNotes: 'مجاني لمرضى الباقات.',
    hasBookings: false,
  },
  'svc-12': {
    description: 'قياس تركيب الجسم ونظام غذائي لمدة شهر.',
    pricingType: 'AFTER_SERVICE',
    price: null,
    agentNotes: 'السعر يتحدد حسب البرنامج المختار بعد الاستشارة.',
    hasBookings: false,
  },
  'svc-13': { description: null, bookable: false, hasBookings: true },
  'svc-14': {
    description: 'شفط دهون بالفيزر لمنطقة أو أكثر.',
    pricingType: 'STARTING_FROM',
    price: null,
    priceMin: '35000',
    priceMax: '70000',
    prepInstructions: 'صيام 8 ساعات قبل العملية.',
    operationChecklist: [
      'تحاليل ما قبل العمليات',
      'رسم قلب',
      'كشف تخدير',
      'إقرار موافقة موقّع',
      'حجز المشد الطبي',
    ],
    postOpInstructions:
      'المشد الطبي 6 أسابيع، المشي الخفيف من اليوم التالي، والمتابعة بعد 3 أيام ثم أسبوعين.',
  },
  'svc-15': {
    description: 'تجميل الأنف الجراحي بالتخدير الكلي.',
    prepInstructions: null,
    operationChecklist: ['أشعة مقطعية على الجيوب', 'تحاليل ما قبل العمليات', 'كشف تخدير'],
    postOpInstructions: null,
    bookable: false,
    agentNotes: null,
    branches: [branchPrice('br-3')],
  },
};

const buildService = (seed: (typeof SERVICES)[number]): Service => {
  const extra = SERVICE_EXTRAS[seed.id] ?? {};
  const pricingType = extra.pricingType ?? 'FIXED';
  const providers: ServiceProvider[] = seed.doctorIds.map((doctorId) => ({
    doctorId,
    doctorName: doctorName(doctorId),
    price: extra.providerOverrides?.[doctorId]?.price ?? null,
    durationMin: extra.providerOverrides?.[doctorId]?.durationMin ?? null,
  }));
  return {
    id: seed.id,
    categoryId: seed.categoryId,
    categoryName: categoryName(seed.categoryId),
    name: seed.name,
    description: extra.description ?? null,
    prepInstructions: extra.prepInstructions ?? null,
    agentNotes: extra.agentNotes ?? null,
    kind: seed.kind,
    pricingType,
    price: 'price' in extra ? (extra.price ?? null) : seed.price,
    unitLabel: extra.unitLabel ?? null,
    minQuantity: extra.minQuantity ?? null,
    priceMin: extra.priceMin ?? null,
    priceMax: extra.priceMax ?? null,
    durationMin: seed.durationMin,
    bookable: extra.bookable ?? true,
    isActive: seed.isActive,
    operationChecklist: extra.operationChecklist ?? [],
    postOpInstructions: extra.postOpInstructions ?? null,
    preCheckServiceId: extra.preCheckServiceId ?? null,
    preCheckFeeDeducted: extra.preCheckFeeDeducted ?? false,
    allBranches: !extra.branches,
    branches: extra.branches ?? [],
    tiers: extra.tiers ?? [],
    providers,
    hasBookings: extra.hasBookings ?? true,
  };
};

export const services: Service[] = SERVICES.map(buildService);

export const serviceName = (id: ID) => services.find((s) => s.id === id)?.name ?? '';

// ----------------------------------------------------------------- packages

export const item = (
  creditType: PackageItem['creditType'],
  quantity: number,
  target: { categoryId: ID } | { serviceIds: ID[] }
): PackageItem =>
  'categoryId' in target
    ? {
        creditType,
        quantity,
        categoryId: target.categoryId,
        categoryName: categoryName(target.categoryId),
        serviceIds: [],
        serviceNames: [],
      }
    : {
        creditType,
        quantity,
        categoryId: null,
        categoryName: null,
        serviceIds: target.serviceIds,
        serviceNames: target.serviceIds.map(serviceName),
      };

const PACKAGE_EXTRAS: Record<ID, Partial<Package>> = {
  'pkg-1': {
    description: '6 جلسات ليزر لمنطقة واحدة بسعر مخفّض.',
    terms: 'صالحة 6 شهور من تاريخ الشراء. غير قابلة للاسترداد بعد أول جلسة.',
    agentNotes: 'رشّح الباقة لأي مريض حجز جلستين ليزر أو أكثر.',
    branches: [branchPrice('br-1'), branchPrice('br-2', '4200'), branchPrice('br-3', '4900')],
    soldCount: 34,
  },
  'pkg-2': {
    description: '10 جلسات علاج طبيعي مع تقييم مجاني.',
    terms: 'صالحة 3 شهور. يمكن نقل الجلسات لفرد من العائلة بموافقة الإدارة.',
    agentNotes: null,
    items: [
      item('SESSIONS', 10, { serviceIds: ['svc-10'] }),
      item('SESSIONS', 1, { serviceIds: ['svc-11'] }),
    ],
    soldCount: 21,
  },
  'pkg-3': {
    description: '3 جلسات تنظيف وتلميع على مدار السنة.',
    terms: null,
    agentNotes: 'مناسبة للعائلات، كل باقة لمريض واحد.',
    soldCount: 48,
  },
  'pkg-4': {
    description: 'برنامج نضارة: تقشير وجلسات بوتوكس خفيفة.',
    terms: 'صالحة 4 شهور. وحدات البوتوكس تُستخدم على أكثر من جلسة.',
    agentNotes: null,
    items: [
      item('SESSIONS', 5, { categoryId: 'cat-2' }),
      item('UNITS', 50, { serviceIds: ['svc-9'] }),
    ],
    branches: [branchPrice('br-2'), branchPrice('br-3')],
    isActive: false,
    soldCount: 7,
  },
};

const buildPackage = (seed: (typeof PACKAGES)[number]): Package => {
  const extra = PACKAGE_EXTRAS[seed.id] ?? {};
  return {
    id: seed.id,
    categoryId: seed.categoryId,
    categoryName: categoryName(seed.categoryId),
    name: seed.name,
    description: extra.description ?? null,
    terms: extra.terms ?? null,
    agentNotes: extra.agentNotes ?? null,
    price: seed.price,
    validityDays: seed.validityDays,
    allBranches: !extra.branches,
    isActive: extra.isActive ?? true,
    branches: extra.branches ?? [],
    items: extra.items ?? [item('SESSIONS', seed.quantity, { serviceIds: seed.serviceIds })],
    soldCount: extra.soldCount ?? 0,
  };
};

export const packages: Package[] = [
  ...PACKAGES.map(buildPackage),
  {
    id: 'pkg-5',
    categoryId: 'cat-3',
    categoryName: categoryName('cat-3'),
    name: 'باقة تأهيل بعد الإصابة',
    description: '15 جلسة علاج طبيعي لأي خدمة في القسم.',
    terms: null,
    agentNotes: null,
    price: '4200',
    validityDays: 120,
    allBranches: true,
    isActive: true,
    branches: [],
    items: [item('SESSIONS', 15, { categoryId: 'cat-3' })],
    soldCount: 0,
  },
];

export const packageName = (id: ID) => packages.find((p) => p.id === id)?.name ?? '';

// ------------------------------------------------------------------- offers

export const target = {
  service: (id: ID): OfferTarget => ({
    serviceId: id,
    packageId: null,
    categoryId: null,
    name: serviceName(id),
  }),
  pkg: (id: ID): OfferTarget => ({
    serviceId: null,
    packageId: id,
    categoryId: null,
    name: packageName(id),
  }),
  category: (id: ID): OfferTarget => ({
    serviceId: null,
    packageId: null,
    categoryId: id,
    name: categoryName(id),
  }),
};

/** Same rule as the backend: expired first, then paused, then scheduled. */
export function offerStatus(offer: Pick<Offer, 'isActive' | 'startsAt' | 'endsAt'>): OfferStatus {
  const today = day(0);
  if (offer.endsAt && offer.endsAt < today) return 'EXPIRED';
  if (!offer.isActive) return 'PAUSED';
  if (offer.startsAt && offer.startsAt > today) return 'SCHEDULED';
  return 'ACTIVE';
}

type OfferSeed = Omit<Offer, 'status' | 'branchNames'>;

const OFFER_DEFAULTS = {
  value: null,
  buyQty: null,
  getQty: null,
  rewardValidityDays: null,
  allBranches: true,
  branchIds: [],
} satisfies Partial<OfferSeed>;

export const withStatus = (offer: OfferSeed): Offer => ({
  ...offer,
  branchNames: offer.allBranches ? [] : offer.branchIds.map((id) => findBranch(id).name),
  status: offerStatus(offer),
});

export const offers: Offer[] = (
  [
    {
      ...OFFER_DEFAULTS,
      id: 'off-1',
      name: 'خصم الشتاء على الليزر',
      label: 'خصم 20% على الليزر',
      type: 'PERCENT_OFF',
      value: 20,
      startsAt: day(-10),
      endsAt: day(20),
      isActive: true,
      targets: [target.service('svc-7'), target.pkg('pkg-1')],
      usedCount: 42,
    },
    {
      ...OFFER_DEFAULTS,
      id: 'off-2',
      name: 'كشف أسنان مخفّض',
      label: 'وفّر 100 ج.م على الكشف',
      type: 'AMOUNT_OFF',
      value: 100,
      startsAt: null,
      endsAt: null,
      isActive: true,
      allBranches: false,
      branchIds: ['br-1', 'br-2'],
      targets: [target.service('svc-1')],
      usedCount: 118,
    },
    {
      ...OFFER_DEFAULTS,
      id: 'off-3',
      name: 'تنظيف بسعر ثابت',
      label: 'تنظيف الأسنان بـ 450 ج.م',
      type: 'FIXED_PRICE',
      value: 450,
      startsAt: day(-3),
      endsAt: day(4),
      isActive: true,
      targets: [target.service('svc-2')],
      usedCount: 9,
    },
    {
      ...OFFER_DEFAULTS,
      id: 'off-4',
      name: 'اشتري باقة واحصل على هدية',
      label: 'باقة ليزر + 2 جلسة هدية',
      type: 'BUY_X_GET_Y',
      buyQty: 1,
      getQty: 2,
      rewardValidityDays: 60,
      startsAt: day(-30),
      endsAt: null,
      isActive: true,
      targets: [target.pkg('pkg-1')],
      usedCount: 15,
    },
    {
      ...OFFER_DEFAULTS,
      id: 'off-5',
      name: 'وحدات بوتوكس إضافية',
      label: '+10 وحدات بوتوكس مجانًا',
      type: 'BONUS_UNITS',
      value: 10,
      startsAt: day(-5),
      endsAt: day(25),
      isActive: true,
      allBranches: false,
      branchIds: ['br-3'],
      targets: [target.service('svc-9')],
      usedCount: 6,
    },
    {
      ...OFFER_DEFAULTS,
      id: 'off-6',
      name: 'عرض رمضان على الجلدية',
      label: 'خصم 15% على كل خدمات الجلدية',
      type: 'PERCENT_OFF',
      value: 15,
      startsAt: day(14),
      endsAt: day(44),
      isActive: true,
      targets: [target.category('cat-2')],
      usedCount: 0,
    },
    {
      ...OFFER_DEFAULTS,
      id: 'off-7',
      name: 'باقة العلاج الطبيعي بسعر خاص',
      label: 'الباقة بـ 2500 ج.م بدل 3000',
      type: 'FIXED_PRICE',
      value: 2500,
      startsAt: day(7),
      endsAt: day(37),
      isActive: true,
      targets: [target.pkg('pkg-2')],
      usedCount: 0,
    },
    {
      ...OFFER_DEFAULTS,
      id: 'off-8',
      name: 'خصم التبييض',
      label: 'وفّر 500 ج.م على التبييض',
      type: 'AMOUNT_OFF',
      value: 500,
      startsAt: day(-20),
      endsAt: day(10),
      isActive: false,
      targets: [target.service('svc-4')],
      usedCount: 23,
    },
    {
      ...OFFER_DEFAULTS,
      id: 'off-9',
      name: 'جلسة علاج طبيعي هدية',
      label: 'احجز 5 جلسات والسادسة هدية',
      type: 'BUY_X_GET_Y',
      buyQty: 5,
      getQty: 1,
      rewardValidityDays: 30,
      startsAt: null,
      endsAt: null,
      isActive: false,
      targets: [target.service('svc-10'), target.category('cat-3')],
      usedCount: 4,
    },
    {
      ...OFFER_DEFAULTS,
      id: 'off-10',
      name: 'عرض الصيف على النضارة',
      label: 'خصم 25% على باقة النضارة',
      type: 'PERCENT_OFF',
      value: 25,
      startsAt: day(-150),
      endsAt: day(-90),
      isActive: true,
      targets: [target.pkg('pkg-4'), target.service('svc-8')],
      usedCount: 31,
    },
    {
      ...OFFER_DEFAULTS,
      id: 'off-11',
      name: 'هدية باقة التنظيف',
      label: 'باقة تنظيف + جلسة هدية',
      type: 'BUY_X_GET_Y',
      buyQty: 1,
      getQty: 1,
      rewardValidityDays: 90,
      startsAt: day(-120),
      endsAt: day(-15),
      isActive: true,
      targets: [target.pkg('pkg-3')],
      usedCount: 12,
    },
  ] satisfies OfferSeed[]
).map(withStatus);

// ---------------------------------------------------------------- templates

type TemplateServiceSeed = Omit<CatalogTemplateService, 'isExisting'>;
type TemplateSeed = Omit<CatalogTemplate, 'categories'> & {
  categories: { name: string; services: TemplateServiceSeed[] }[];
};

const tpl = (
  key: string,
  name: string,
  kind: ServiceKind,
  durationMin: number | null,
  pricingType: PricingType = 'FIXED',
  unitLabel: string | null = null
): TemplateServiceSeed => ({ key, name, kind, pricingType, unitLabel, durationMin });

const TEMPLATE_SEEDS: TemplateSeed[] = [
  {
    key: 'dental',
    label: 'عيادة أسنان',
    description: 'الكشف والحشو والتنظيف والتركيبات والزراعة.',
    categories: [
      {
        name: 'الأسنان',
        services: [
          tpl('dental-exam', 'كشف أسنان', 'CONSULTATION', 20),
          tpl('dental-cleaning', 'تنظيف وتلميع الأسنان', 'PROCEDURE', 40),
          tpl('dental-filling', 'حشو تجميلي', 'PROCEDURE', 30),
          tpl('dental-root', 'حشو عصب', 'PROCEDURE', 60, 'STARTING_FROM'),
          tpl('dental-crown', 'تركيبة زيركون', 'PROCEDURE', 45, 'PER_UNIT', 'سن'),
          tpl('dental-extraction', 'خلع سن', 'PROCEDURE', 20),
        ],
      },
      {
        name: 'تقويم وزراعة',
        services: [
          tpl('dental-ortho', 'تقويم الأسنان', 'SESSION', 30, 'STARTING_FROM'),
          tpl('dental-implant', 'زراعة سن', 'OPERATION', 90, 'STARTING_FROM'),
          tpl('dental-followup', 'متابعة تقويم', 'FOLLOW_UP', 15),
        ],
      },
    ],
  },
  {
    key: 'dermatology',
    label: 'عيادة جلدية وتجميل',
    description: 'الكشف والليزر والتقشير والحقن التجميلية.',
    categories: [
      {
        name: 'الجلدية',
        services: [
          tpl('derm-exam', 'كشف جلدية', 'CONSULTATION', 20),
          tpl('derm-followup', 'استشارة متابعة', 'FOLLOW_UP', 15, 'FREE'),
          tpl('derm-peel', 'تقشير كيميائي', 'SESSION', 40),
          tpl('derm-hydra', 'هيدرافيشل', 'SESSION', 60),
        ],
      },
      {
        name: 'الليزر والحقن',
        services: [
          tpl('derm-laser', 'جلسة ليزر إزالة الشعر', 'SESSION', 45, 'TIERED'),
          tpl('derm-botox', 'حقن البوتوكس', 'PROCEDURE', 30, 'PER_UNIT', 'وحدة'),
          tpl('derm-filler', 'حقن الفيلر', 'PROCEDURE', 30, 'PER_UNIT', 'سم'),
          tpl('derm-prp', 'جلسة بلازما للشعر', 'SESSION', 45),
        ],
      },
    ],
  },
  {
    key: 'physio',
    label: 'مركز علاج طبيعي',
    description: 'التقييم وجلسات التأهيل والعلاج اليدوي.',
    categories: [
      {
        name: 'العلاج الطبيعي',
        services: [
          tpl('physio-assess', 'تقييم إصابة', 'CONSULTATION', 30),
          tpl('physio-session', 'جلسة علاج طبيعي', 'SESSION', 45),
          tpl('physio-manual', 'علاج يدوي', 'SESSION', 30),
          tpl('physio-shock', 'موجات تصادمية', 'SESSION', 20, 'PER_UNIT', 'جلسة'),
          tpl('physio-cupping', 'حجامة طبية', 'SESSION', 30),
          tpl('physio-home', 'جلسة منزلية', 'SESSION', 60, 'AFTER_SERVICE'),
          tpl('physio-rehab', 'تأهيل بعد العمليات', 'SESSION', 60, 'STARTING_FROM'),
        ],
      },
    ],
  },
];

/** Templates with `isExisting` computed against the live services list. */
export const catalogTemplates = (): CatalogTemplate[] =>
  TEMPLATE_SEEDS.map((template) => ({
    ...template,
    categories: template.categories.map((category) => ({
      ...category,
      services: category.services.map((service) => ({
        ...service,
        isExisting: services.some((s) => s.name === service.name),
      })),
    })),
  }));

// ------------------------------------------------------------------ derived

export const toCategory = (c: MockCategory): Category => ({
  ...c,
  servicesCount: services.filter((s) => s.categoryId === c.id).length,
  packagesCount: packages.filter((p) => p.categoryId === c.id).length,
});

export const ALL_BRANCH_IDS = BRANCHES.map((b) => b.id);
