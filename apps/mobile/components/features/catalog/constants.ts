import { CreditType, OfferStatus, OfferType, PricingType, ServiceKind } from '@/apis/@types/common';
import { BadgeTone } from '@/components/shared/ui';

/** Translation keys for each service kind. */
export const SERVICE_KIND_LABEL: Record<ServiceKind, string> = {
  CONSULTATION: 'CATALOG_KIND_CONSULTATION',
  FOLLOW_UP: 'CATALOG_KIND_FOLLOW_UP',
  PROCEDURE: 'CATALOG_KIND_PROCEDURE',
  SESSION: 'CATALOG_KIND_SESSION',
  TEST: 'CATALOG_KIND_TEST',
  OPERATION: 'CATALOG_KIND_OPERATION',
};
export const SERVICE_KINDS = Object.keys(SERVICE_KIND_LABEL) as ServiceKind[];

export const PRICING_TYPE_LABEL: Record<PricingType, string> = {
  FIXED: 'CATALOG_PRICING_FIXED',
  PER_UNIT: 'CATALOG_PRICING_PER_UNIT',
  STARTING_FROM: 'CATALOG_PRICING_STARTING_FROM',
  TIERED: 'CATALOG_PRICING_TIERED',
  AFTER_SERVICE: 'CATALOG_PRICING_AFTER_SERVICE',
  FREE: 'CATALOG_PRICING_FREE',
};
export const PRICING_TYPES = Object.keys(PRICING_TYPE_LABEL) as PricingType[];

export const CREDIT_TYPE_LABEL: Record<CreditType, string> = {
  SESSIONS: 'PKG_CREDIT_SESSIONS',
  UNITS: 'PKG_CREDIT_UNITS',
};

/** Validity presets (days) offered as chips in the package form. */
export const VALIDITY_PRESETS: { days: number; label: string }[] = [
  { days: 30, label: 'PKG_VALIDITY_MONTH' },
  { days: 90, label: 'PKG_VALIDITY_3_MONTHS' },
  { days: 180, label: 'PKG_VALIDITY_6_MONTHS' },
  { days: 270, label: 'PKG_VALIDITY_9_MONTHS' },
  { days: 365, label: 'PKG_VALIDITY_YEAR' },
];

export const OFFER_TYPE_LABEL: Record<OfferType, string> = {
  PERCENT_OFF: 'OFFER_TYPE_PERCENT_OFF',
  AMOUNT_OFF: 'OFFER_TYPE_AMOUNT_OFF',
  FIXED_PRICE: 'OFFER_TYPE_FIXED_PRICE',
  BUY_X_GET_Y: 'OFFER_TYPE_BUY_X_GET_Y',
  BONUS_UNITS: 'OFFER_TYPE_BONUS_UNITS',
};
export const OFFER_TYPES = Object.keys(OFFER_TYPE_LABEL) as OfferType[];

export const OFFER_STATUS_META: Record<OfferStatus, { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'OFFER_STATUS_ACTIVE', tone: 'success' },
  SCHEDULED: { label: 'OFFER_STATUS_SCHEDULED', tone: 'info' },
  PAUSED: { label: 'OFFER_STATUS_PAUSED', tone: 'warning' },
  EXPIRED: { label: 'OFFER_STATUS_EXPIRED', tone: 'neutral' },
};
export const OFFER_STATUSES = Object.keys(OFFER_STATUS_META) as OfferStatus[];

export type CatalogTab = 'services' | 'packages' | 'offers';
