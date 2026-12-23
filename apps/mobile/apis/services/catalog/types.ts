import {
  CreditType,
  DateString,
  ID,
  Money,
  OfferStatus,
  OfferType,
  PricingType,
  ServiceKind,
} from '@/apis/@types/common';

/**
 * Catalog: categories, services, packages and offers (the web "الخدمات" area).
 * Lists are small per clinic, so they come back whole (not paginated): the
 * services list is grouped by category and the offers list is filtered by status
 * on the device.
 */

// ---------------------------------------------------------------- categories

export interface Category {
  id: ID;
  name: string;
  sortOrder: number;
  isActive: boolean;
  servicesCount: number;
  packagesCount: number;
}

export interface CreateCategoryBody {
  name: string;
}

export interface UpdateCategoryBody {
  name?: string;
  isActive?: boolean;
}

/** Full new order of the clinic's categories (ids, first to last). */
export interface ReorderCategoriesBody {
  ids: ID[];
}

// ------------------------------------------------------------------ services

/** A branch the service (or package) is offered in, with an optional own price. */
export interface CatalogBranchPrice {
  branchId: ID;
  branchName: string;
  /** Overrides the base price in this branch. */
  price: Money | null;
}

export interface ServiceTier {
  minQty: number;
  /** Null on the last tier: "and more". */
  maxQty: number | null;
  /** Total price for a quantity in this tier. */
  price: Money;
}

export interface ServiceProvider {
  doctorId: ID;
  doctorName: string;
  /** Overrides the service price when booked with this provider. */
  price: Money | null;
  /** Overrides the service duration when booked with this provider. */
  durationMin: number | null;
}

export interface Service {
  id: ID;
  categoryId: ID;
  categoryName: string;
  name: string;
  description: string | null;
  prepInstructions: string | null;
  agentNotes: string | null;
  kind: ServiceKind;
  pricingType: PricingType;
  price: Money | null;
  unitLabel: string | null;
  minQuantity: number | null;
  priceMin: Money | null;
  priceMax: Money | null;
  durationMin: number | null;
  bookable: boolean;
  isActive: boolean;
  operationChecklist: string[];
  postOpInstructions: string | null;
  preCheckServiceId: ID | null;
  preCheckFeeDeducted: boolean;
  allBranches: boolean;
  branches: CatalogBranchPrice[];
  tiers: ServiceTier[];
  providers: ServiceProvider[];
  /** Used in appointments: it can be disabled but not deleted. */
  hasBookings: boolean;
}

export interface GetServicesParams {
  search?: string;
}

export interface ServiceBody {
  categoryId: ID;
  name: string;
  description: string | null;
  prepInstructions: string | null;
  agentNotes: string | null;
  kind: ServiceKind;
  pricingType: PricingType;
  price: Money | null;
  unitLabel: string | null;
  minQuantity: number | null;
  priceMin: Money | null;
  priceMax: Money | null;
  durationMin: number | null;
  bookable: boolean;
  operationChecklist: string[];
  postOpInstructions: string | null;
  preCheckServiceId: ID | null;
  preCheckFeeDeducted: boolean;
  allBranches: boolean;
  branches: { branchId: ID; price: Money | null }[];
  tiers: ServiceTier[];
  providers: { doctorId: ID; price: Money | null; durationMin: number | null }[];
}

// ----------------------------------------------------------------- templates

export interface CatalogTemplateService {
  /** Stable key inside the template. */
  key: string;
  name: string;
  kind: ServiceKind;
  pricingType: PricingType;
  unitLabel: string | null;
  durationMin: number | null;
  /** A service with the same name already exists: it will be skipped. */
  isExisting: boolean;
}

export interface CatalogTemplateCategory {
  name: string;
  services: CatalogTemplateService[];
}

/** Starter catalog for one clinic type (dental, dermatology, physiotherapy...). */
export interface CatalogTemplate {
  key: string;
  label: string;
  description: string;
  categories: CatalogTemplateCategory[];
}

/** Services are created disabled and without prices. */
export interface ApplyTemplateBody {
  templateKey: string;
  serviceKeys: string[];
}

export interface ApplyTemplateResponse {
  services: number;
  categories: number;
  skipped: number;
}

// ------------------------------------------------------------------ packages

export interface PackageItem {
  creditType: CreditType;
  quantity: number;
  /** A whole category, or null with specific `serviceIds`. */
  categoryId: ID | null;
  categoryName: string | null;
  serviceIds: ID[];
  serviceNames: string[];
}

export interface Package {
  id: ID;
  categoryId: ID;
  categoryName: string;
  name: string;
  description: string | null;
  terms: string | null;
  agentNotes: string | null;
  price: Money;
  validityDays: number;
  allBranches: boolean;
  isActive: boolean;
  branches: CatalogBranchPrice[];
  items: PackageItem[];
  /** Sold to patients: it can be disabled but not deleted. */
  soldCount: number;
}

export interface PackageBody {
  categoryId: ID;
  name: string;
  description: string | null;
  terms: string | null;
  agentNotes: string | null;
  price: Money;
  validityDays: number;
  allBranches: boolean;
  branches: { branchId: ID; price: Money | null }[];
  items: { creditType: CreditType; quantity: number; categoryId: ID | null; serviceIds: ID[] }[];
}

// -------------------------------------------------------------------- offers

/** One thing an offer applies to: a service, a package or a whole category. */
export interface OfferTarget {
  serviceId: ID | null;
  packageId: ID | null;
  categoryId: ID | null;
  name: string;
}

export interface Offer {
  id: ID;
  /** Internal name. */
  name: string;
  /** Shown to the patient next to the price. */
  label: string;
  type: OfferType;
  value: number | null;
  buyQty: number | null;
  getQty: number | null;
  rewardValidityDays: number | null;
  /** "YYYY-MM-DD"; both empty = always on. */
  startsAt: DateString | null;
  endsAt: DateString | null;
  isActive: boolean;
  allBranches: boolean;
  branchIds: ID[];
  branchNames: string[];
  targets: OfferTarget[];
  /** Derived on the backend from isActive + dates on the clinic's today. */
  status: OfferStatus;
  usedCount: number;
}

export interface OfferBody {
  name: string;
  label: string;
  type: OfferType;
  value: number | null;
  buyQty: number | null;
  getQty: number | null;
  rewardValidityDays: number | null;
  startsAt: DateString | null;
  endsAt: DateString | null;
  isActive: boolean;
  allBranches: boolean;
  branchIds: ID[];
  categoryIds: ID[];
  serviceIds: ID[];
  packageIds: ID[];
}
