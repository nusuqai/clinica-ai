/** Dummy-data routes for the catalog feature. TEMPORARY — see apis/mocks/router.ts. */
import {
  ApplyTemplateBody,
  ApplyTemplateResponse,
  CatalogTemplate,
  Category,
  CreateCategoryBody,
  Offer,
  OfferBody,
  Package,
  PackageBody,
  ReorderCategoriesBody,
  Service,
  ServiceBody,
  UpdateCategoryBody,
} from '@/apis/services/catalog/types';
import { SuccessResponse } from '@/apis/@types/general';
import { ID } from '@/apis/@types/common';
import {
  branchPrice,
  catalogTemplates,
  categories,
  categoryName,
  doctorName,
  item,
  offers,
  packages,
  services,
  target,
  toCategory,
  withStatus,
} from '../data/catalog';
import { MockRoute, mockError } from '../router';
import { matchesSearch, newId, ok, readBody } from '../utils';

const findOr404 = <T extends { id: ID }>(list: T[], id: ID, message: string): T => {
  const found = list.find((entry) => entry.id === id);
  if (!found) throw mockError(404, message);
  return found;
};

const removeById = <T extends { id: ID }>(list: T[], id: ID) => {
  const index = list.findIndex((entry) => entry.id === id);
  if (index >= 0) list.splice(index, 1);
};

const replaceIn = <T extends { id: ID }>(list: T[], next: T): T => {
  const index = list.findIndex((entry) => entry.id === next.id);
  if (index >= 0) list[index] = next;
  return next;
};

/** `body.key` when sent (null included), else the current value. */
const pick = <B extends object, K extends keyof B, V>(body: B, key: K, current: V): V =>
  body[key] !== undefined ? (body[key] as unknown as V) : current;

// ---------------------------------------------------------------- builders

const EMPTY_SERVICE: Service = {
  id: '',
  categoryId: 'cat-1',
  categoryName: '',
  name: '',
  description: null,
  prepInstructions: null,
  agentNotes: null,
  kind: 'CONSULTATION',
  pricingType: 'FIXED',
  price: null,
  unitLabel: null,
  minQuantity: null,
  priceMin: null,
  priceMax: null,
  durationMin: null,
  bookable: true,
  isActive: true,
  operationChecklist: [],
  postOpInstructions: null,
  preCheckServiceId: null,
  preCheckFeeDeducted: false,
  allBranches: true,
  branches: [],
  tiers: [],
  providers: [],
  hasBookings: false,
};

const serviceFromBody = (body: Partial<ServiceBody>, base: Service): Service => {
  const categoryId = body.categoryId ?? base.categoryId;
  return {
    ...base,
    categoryId,
    categoryName: categoryName(categoryId),
    name: body.name ?? base.name,
    description: pick(body, 'description', base.description),
    prepInstructions: pick(body, 'prepInstructions', base.prepInstructions),
    agentNotes: pick(body, 'agentNotes', base.agentNotes),
    kind: body.kind ?? base.kind,
    pricingType: body.pricingType ?? base.pricingType,
    price: pick(body, 'price', base.price),
    unitLabel: pick(body, 'unitLabel', base.unitLabel),
    minQuantity: pick(body, 'minQuantity', base.minQuantity),
    priceMin: pick(body, 'priceMin', base.priceMin),
    priceMax: pick(body, 'priceMax', base.priceMax),
    durationMin: pick(body, 'durationMin', base.durationMin),
    bookable: body.bookable ?? base.bookable,
    operationChecklist: body.operationChecklist ?? base.operationChecklist,
    postOpInstructions: pick(body, 'postOpInstructions', base.postOpInstructions),
    preCheckServiceId: pick(body, 'preCheckServiceId', base.preCheckServiceId),
    preCheckFeeDeducted: body.preCheckFeeDeducted ?? base.preCheckFeeDeducted,
    allBranches: body.allBranches ?? base.allBranches,
    branches: body.branches
      ? body.branches.map((b) => branchPrice(b.branchId, b.price))
      : base.branches,
    tiers: body.tiers ?? base.tiers,
    providers: body.providers
      ? body.providers.map((p) => ({ ...p, doctorName: doctorName(p.doctorId) }))
      : base.providers,
  };
};

const EMPTY_PACKAGE: Package = {
  id: '',
  categoryId: 'cat-1',
  categoryName: '',
  name: '',
  description: null,
  terms: null,
  agentNotes: null,
  price: '0',
  validityDays: 90,
  allBranches: true,
  isActive: true,
  branches: [],
  items: [],
  soldCount: 0,
};

const packageFromBody = (body: Partial<PackageBody>, base: Package): Package => {
  const categoryId = body.categoryId ?? base.categoryId;
  return {
    ...base,
    categoryId,
    categoryName: categoryName(categoryId),
    name: body.name ?? base.name,
    description: pick(body, 'description', base.description),
    terms: pick(body, 'terms', base.terms),
    agentNotes: pick(body, 'agentNotes', base.agentNotes),
    price: body.price ?? base.price,
    validityDays: body.validityDays ?? base.validityDays,
    allBranches: body.allBranches ?? base.allBranches,
    branches: body.branches
      ? body.branches.map((b) => branchPrice(b.branchId, b.price))
      : base.branches,
    items: body.items
      ? body.items.map((i) =>
          i.categoryId
            ? item(i.creditType, i.quantity, { categoryId: i.categoryId })
            : item(i.creditType, i.quantity, { serviceIds: i.serviceIds })
        )
      : base.items,
  };
};

const EMPTY_OFFER: Offer = {
  id: '',
  name: '',
  label: '',
  type: 'PERCENT_OFF',
  value: null,
  buyQty: null,
  getQty: null,
  rewardValidityDays: null,
  startsAt: null,
  endsAt: null,
  isActive: true,
  allBranches: true,
  branchIds: [],
  branchNames: [],
  targets: [],
  status: 'ACTIVE',
  usedCount: 0,
};

const offerFromBody = (body: Partial<OfferBody>, base: Offer): Offer => {
  const hasTargets = body.categoryIds || body.serviceIds || body.packageIds;
  return withStatus({
    id: base.id,
    name: body.name ?? base.name,
    label: body.label ?? base.label,
    type: body.type ?? base.type,
    value: pick(body, 'value', base.value),
    buyQty: pick(body, 'buyQty', base.buyQty),
    getQty: pick(body, 'getQty', base.getQty),
    rewardValidityDays: pick(body, 'rewardValidityDays', base.rewardValidityDays),
    startsAt: pick(body, 'startsAt', base.startsAt),
    endsAt: pick(body, 'endsAt', base.endsAt),
    isActive: body.isActive ?? base.isActive,
    allBranches: body.allBranches ?? base.allBranches,
    branchIds: body.branchIds ?? base.branchIds,
    targets: hasTargets
      ? [
          ...(body.serviceIds ?? []).map(target.service),
          ...(body.packageIds ?? []).map(target.pkg),
          ...(body.categoryIds ?? []).map(target.category),
        ]
      : base.targets,
    usedCount: base.usedCount,
  });
};

// ------------------------------------------------------------------ routes

const routes: MockRoute[] = [
  // categories
  {
    method: 'GET',
    path: '/catalog/categories',
    handler: (): Category[] =>
      [...categories].sort((a, b) => a.sortOrder - b.sortOrder).map(toCategory),
  },
  {
    method: 'POST',
    path: '/catalog/categories',
    handler: ({ body }): Category => {
      const category = {
        id: newId('cat'),
        name: readBody<CreateCategoryBody>(body).name ?? '',
        sortOrder: categories.length + 1,
        isActive: true,
      };
      categories.push(category);
      return toCategory(category);
    },
  },
  {
    method: 'PUT',
    path: '/catalog/categories/order',
    handler: ({ body }): SuccessResponse => {
      (readBody<ReorderCategoriesBody>(body).ids ?? []).forEach((id, index) => {
        const category = categories.find((c) => c.id === id);
        if (category) category.sortOrder = index + 1;
      });
      return ok;
    },
  },
  {
    method: 'PATCH',
    path: '/catalog/categories/:id',
    handler: ({ params, body }): Category => {
      const category = findOr404(categories, params.id, 'التصنيف غير موجود');
      const patch = readBody<UpdateCategoryBody>(body);
      if (patch.name !== undefined) category.name = patch.name;
      if (patch.isActive !== undefined) category.isActive = patch.isActive;
      services
        .filter((s) => s.categoryId === category.id)
        .forEach((s) => (s.categoryName = category.name));
      packages
        .filter((p) => p.categoryId === category.id)
        .forEach((p) => (p.categoryName = category.name));
      return toCategory(category);
    },
  },
  {
    method: 'DELETE',
    path: '/catalog/categories/:id',
    handler: ({ params }): SuccessResponse => {
      if (services.some((s) => s.categoryId === params.id)) {
        throw mockError(400, 'لا يمكن حذف تصنيف به خدمات');
      }
      removeById(categories, params.id);
      return ok;
    },
  },

  // services
  {
    method: 'GET',
    path: '/catalog/services',
    handler: ({ query }): Service[] =>
      services.filter((s) => matchesSearch(query.search, s.name, s.categoryName, s.description)),
  },
  {
    method: 'GET',
    path: '/catalog/services/:id',
    handler: ({ params }): Service => findOr404(services, params.id, 'الخدمة غير موجودة'),
  },
  {
    method: 'POST',
    path: '/catalog/services',
    handler: ({ body }): Service => {
      const service = serviceFromBody(readBody<ServiceBody>(body), {
        ...EMPTY_SERVICE,
        id: newId('svc'),
      });
      services.push(service);
      return service;
    },
  },
  {
    method: 'PATCH',
    path: '/catalog/services/:id/active',
    handler: ({ params, body }): Service => {
      const service = findOr404(services, params.id, 'الخدمة غير موجودة');
      service.isActive = readBody<{ isActive: boolean }>(body).isActive ?? !service.isActive;
      return service;
    },
  },
  {
    method: 'PATCH',
    path: '/catalog/services/:id',
    handler: ({ params, body }): Service => {
      const service = findOr404(services, params.id, 'الخدمة غير موجودة');
      return replaceIn(services, serviceFromBody(readBody<ServiceBody>(body), service));
    },
  },
  {
    method: 'DELETE',
    path: '/catalog/services/:id',
    handler: ({ params }): SuccessResponse => {
      const service = findOr404(services, params.id, 'الخدمة غير موجودة');
      if (service.hasBookings) throw mockError(400, 'الخدمة مستخدمة في مواعيد، يمكن إيقافها فقط');
      removeById(services, params.id);
      return ok;
    },
  },

  // templates
  {
    method: 'GET',
    path: '/catalog/templates',
    handler: (): CatalogTemplate[] => catalogTemplates(),
  },
  {
    method: 'POST',
    path: '/catalog/templates/apply',
    handler: ({ body }): ApplyTemplateResponse => {
      const { templateKey, serviceKeys = [] } = readBody<ApplyTemplateBody>(body);
      const template = catalogTemplates().find((t) => t.key === templateKey);
      if (!template) throw mockError(404, 'القالب غير موجود');
      const result: ApplyTemplateResponse = { services: 0, categories: 0, skipped: 0 };
      template.categories.forEach((group) => {
        let category = categories.find((c) => c.name === group.name);
        group.services
          .filter((s) => serviceKeys.includes(s.key))
          .forEach((templateService) => {
            if (templateService.isExisting) {
              result.skipped += 1;
              return;
            }
            if (!category) {
              category = {
                id: newId('cat'),
                name: group.name,
                sortOrder: categories.length + 1,
                isActive: true,
              };
              categories.push(category);
              result.categories += 1;
            }
            services.push({
              ...EMPTY_SERVICE,
              id: newId('svc'),
              categoryId: category.id,
              categoryName: category.name,
              name: templateService.name,
              kind: templateService.kind,
              pricingType: templateService.pricingType,
              unitLabel: templateService.unitLabel,
              durationMin: templateService.durationMin,
              isActive: false,
            });
            result.services += 1;
          });
      });
      return result;
    },
  },

  // packages
  { method: 'GET', path: '/catalog/packages', handler: (): Package[] => packages },
  {
    method: 'GET',
    path: '/catalog/packages/:id',
    handler: ({ params }): Package => findOr404(packages, params.id, 'الباقة غير موجودة'),
  },
  {
    method: 'POST',
    path: '/catalog/packages',
    handler: ({ body }): Package => {
      const pkg = packageFromBody(readBody<PackageBody>(body), {
        ...EMPTY_PACKAGE,
        id: newId('pkg'),
      });
      packages.push(pkg);
      return pkg;
    },
  },
  {
    method: 'PATCH',
    path: '/catalog/packages/:id/active',
    handler: ({ params, body }): Package => {
      const pkg = findOr404(packages, params.id, 'الباقة غير موجودة');
      pkg.isActive = readBody<{ isActive: boolean }>(body).isActive ?? !pkg.isActive;
      return pkg;
    },
  },
  {
    method: 'PATCH',
    path: '/catalog/packages/:id',
    handler: ({ params, body }): Package => {
      const pkg = findOr404(packages, params.id, 'الباقة غير موجودة');
      return replaceIn(packages, packageFromBody(readBody<PackageBody>(body), pkg));
    },
  },
  {
    method: 'DELETE',
    path: '/catalog/packages/:id',
    handler: ({ params }): SuccessResponse => {
      const pkg = findOr404(packages, params.id, 'الباقة غير موجودة');
      if (pkg.soldCount > 0) throw mockError(400, 'الباقة مباعة لمرضى، يمكن إيقافها فقط');
      removeById(packages, params.id);
      return ok;
    },
  },

  // offers (status depends on today, so it is recomputed on every read)
  { method: 'GET', path: '/catalog/offers', handler: (): Offer[] => offers.map(withStatus) },
  {
    method: 'GET',
    path: '/catalog/offers/:id',
    handler: ({ params }): Offer => withStatus(findOr404(offers, params.id, 'العرض غير موجود')),
  },
  {
    method: 'POST',
    path: '/catalog/offers',
    handler: ({ body }): Offer => {
      const offer = offerFromBody(readBody<OfferBody>(body), { ...EMPTY_OFFER, id: newId('off') });
      offers.unshift(offer);
      return offer;
    },
  },
  {
    method: 'POST',
    path: '/catalog/offers/:id/duplicate',
    handler: ({ params }): Offer => {
      const source = findOr404(offers, params.id, 'العرض غير موجود');
      const copy = withStatus({
        ...source,
        id: newId('off'),
        name: `${source.name} (نسخة)`,
        isActive: false,
        usedCount: 0,
      });
      offers.unshift(copy);
      return copy;
    },
  },
  {
    method: 'PATCH',
    path: '/catalog/offers/:id/active',
    handler: ({ params, body }): Offer => {
      const offer = findOr404(offers, params.id, 'العرض غير موجود');
      const isActive = readBody<{ isActive: boolean }>(body).isActive ?? !offer.isActive;
      return replaceIn(offers, withStatus({ ...offer, isActive }));
    },
  },
  {
    method: 'PATCH',
    path: '/catalog/offers/:id',
    handler: ({ params, body }): Offer => {
      const offer = findOr404(offers, params.id, 'العرض غير موجود');
      return replaceIn(offers, offerFromBody(readBody<OfferBody>(body), offer));
    },
  },
  {
    method: 'DELETE',
    path: '/catalog/offers/:id',
    handler: ({ params }): SuccessResponse => {
      removeById(offers, params.id);
      return ok;
    },
  },
];

export default routes;
