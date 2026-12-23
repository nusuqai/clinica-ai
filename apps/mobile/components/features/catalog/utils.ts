import { t } from 'i18next';
import { CatalogBranchPrice, Offer, Service } from '@/apis/services/catalog/types';
import { Money } from '@/apis/@types/common';
import { formatDate, formatMoney, formatNumber } from '@/utils/format';

/** Trimmed text, or null when empty. */
export const textOrNull = (value: string | null | undefined): string | null => {
  const trimmed = (value ?? '').trim();
  return trimmed ? trimmed : null;
};

/** A typed number ("1,500" / "1500.5"), or null when empty or invalid. */
export const numberOrNull = (value: string | null | undefined): number | null => {
  const cleaned = (value ?? '').replace(/,/g, '').trim();
  if (!cleaned) return null;
  const number = Number(cleaned);
  return Number.isFinite(number) ? number : null;
};

/** Money travels as a string to keep precision. */
export const moneyOrNull = (value: string | null | undefined): Money | null => {
  const number = numberOrNull(value);
  return number === null ? null : String(number);
};

/** A number or money value back into an input string. */
export const toInput = (value: number | string | null | undefined): string =>
  value === null || value === undefined ? '' : String(value);

/** Form validator for optional numeric inputs. */
export const validateOptionalNumber = (value: string) =>
  !value?.trim() || numberOrNull(value) !== null || 'CATALOG_INVALID_NUMBER';

/** Form validator for required numeric inputs. */
export const validateRequiredNumber = (value: string) =>
  numberOrNull(value) !== null || 'FIELD_REQUIRED';

/** "250 ج.م", "15 ج.م / نبضة", "يبدأ من 500 ج.م"… depending on how it is priced. */
export function servicePriceSummary(service: Service): string {
  switch (service.pricingType) {
    case 'FIXED':
      return service.price ? formatMoney(service.price) : t('CATALOG_PRICE_NOT_SET');
    case 'PER_UNIT':
      return service.price
        ? `${formatMoney(service.price)} / ${service.unitLabel ?? t('UNIT')}`
        : t('CATALOG_PRICE_NOT_SET');
    case 'STARTING_FROM':
      if (service.priceMin && service.priceMax) {
        return `${formatMoney(service.priceMin)} – ${formatMoney(service.priceMax)}`;
      }
      return service.priceMin
        ? `${t('CATALOG_PRICE_FROM')} ${formatMoney(service.priceMin)}`
        : t('CATALOG_PRICING_STARTING_FROM');
    case 'TIERED': {
      const prices = service.tiers.map((tier) => Number(tier.price)).filter(Number.isFinite);
      return prices.length
        ? `${t('CATALOG_PRICE_FROM')} ${formatMoney(Math.min(...prices))} · ${service.tiers.length} ${t('CATALOG_TIERS_SUFFIX')}`
        : t('CATALOG_PRICING_TIERED');
    }
    case 'AFTER_SERVICE':
      return t('CATALOG_PRICING_AFTER_SERVICE');
    case 'FREE':
      return t('CATALOG_PRICING_FREE');
  }
}

/** "كل الفروع", "فرع المعادي، فرع الدقي", "فرع المعادي +2". */
export function branchesSummary(allBranches: boolean, names: string[]): string {
  if (allBranches) return t('ALL_BRANCHES');
  if (!names.length) return t('CATALOG_NO_BRANCHES');
  const shown = names.slice(0, 2).join('، ');
  const more = names.length - 2;
  return more > 0 ? `${shown} +${more}` : shown;
}

export const branchNames = (branches: CatalogBranchPrice[]) => branches.map((b) => b.branchName);

/** "20%", "- 300 ج.م", "1 + 1 هدية", "+ 500 وحدة". */
export function offerValueSummary(offer: Offer): string {
  switch (offer.type) {
    case 'PERCENT_OFF':
      return `${formatNumber(offer.value ?? 0)}%`;
    case 'AMOUNT_OFF':
      return `- ${formatMoney(offer.value ?? 0)}`;
    case 'FIXED_PRICE':
      return formatMoney(offer.value ?? 0);
    case 'BUY_X_GET_Y':
      return `${offer.buyQty ?? 1} + ${offer.getQty ?? 1} ${t('OFFER_GIFT_SUFFIX')}`;
    case 'BONUS_UNITS':
      return `+ ${formatNumber(offer.value ?? 0)} ${t('OFFER_UNIT_SUFFIX')}`;
  }
}

/** Up to three target names, then "+n". */
export function offerTargetsSummary(offer: Offer): string {
  const names = offer.targets.map((target) =>
    target.categoryId ? `${t('OFFER_TARGET_CATEGORY_PREFIX')} ${target.name}` : target.name
  );
  if (!names.length) return t('OFFER_NO_TARGETS');
  return names.length > 3
    ? `${names.slice(0, 3).join('، ')} +${names.length - 3}`
    : names.join('، ');
}

/** "دائم", "1 Dec 2026 – 31 Dec 2026", "من …", "حتى …". */
export function offerPeriod(offer: Offer): string {
  if (!offer.startsAt && !offer.endsAt) return t('OFFER_ALWAYS_ON');
  if (offer.startsAt && offer.endsAt) {
    return `${formatDate(offer.startsAt)} – ${formatDate(offer.endsAt)}`;
  }
  return offer.startsAt
    ? `${t('FROM')} ${formatDate(offer.startsAt)}`
    : `${t('OFFER_UNTIL')} ${formatDate(offer.endsAt)}`;
}
