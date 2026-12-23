import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { Offer, OfferBody } from '@/apis/services/catalog/types';
import { OfferType } from '@/apis/@types/common';
import { useCreateOfferMutation, useUpdateOfferMutation } from '@/apis/services/catalog';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { numberOrNull, textOrNull, toInput } from '../utils';

export interface OfferFormValues {
  name: string;
  label: string;
  type: OfferType;
  value: string;
  buyQty: string;
  getQty: string;
  rewardValidityDays: string;
  /** "YYYY-MM-DD" or null. */
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  allBranches: boolean;
  branchIds: string[];
  categoryIds: string[];
  serviceIds: string[];
  packageIds: string[];
}

/** Which targets each offer type can apply to (mirrors the web rules). */
export const offerTargetRules = (type: OfferType) => ({
  categories: type === 'PERCENT_OFF' || type === 'AMOUNT_OFF',
  services: type !== 'BONUS_UNITS',
  packages: type !== 'BUY_X_GET_Y',
});

/** Offer types whose amount lives in `value`. */
export const offerHasValue = (type: OfferType) => type !== 'BUY_X_GET_Y';

const EMPTY_VALUES: OfferFormValues = {
  name: '',
  label: '',
  type: 'PERCENT_OFF',
  value: '',
  buyQty: '1',
  getQty: '1',
  rewardValidityDays: '90',
  startsAt: null,
  endsAt: null,
  isActive: true,
  allBranches: true,
  branchIds: [],
  categoryIds: [],
  serviceIds: [],
  packageIds: [],
};

const dayKey = (value: string | null) => (value ? value.slice(0, 10) : null);

const toValues = (offer: Offer): OfferFormValues => ({
  name: offer.name,
  label: offer.label,
  type: offer.type,
  value: toInput(offer.value),
  buyQty: toInput(offer.buyQty ?? 1),
  getQty: toInput(offer.getQty ?? 1),
  rewardValidityDays: toInput(offer.rewardValidityDays ?? 90),
  startsAt: dayKey(offer.startsAt),
  endsAt: dayKey(offer.endsAt),
  isActive: offer.isActive,
  allBranches: offer.allBranches,
  branchIds: offer.branchIds,
  categoryIds: offer.targets.flatMap((target) => (target.categoryId ? [target.categoryId] : [])),
  serviceIds: offer.targets.flatMap((target) => (target.serviceId ? [target.serviceId] : [])),
  packageIds: offer.targets.flatMap((target) => (target.packageId ? [target.packageId] : [])),
});

const toBody = (values: OfferFormValues): OfferBody => {
  const rules = offerTargetRules(values.type);
  const isBuyGet = values.type === 'BUY_X_GET_Y';
  return {
    name: values.name.trim(),
    label: values.label.trim(),
    type: values.type,
    value: offerHasValue(values.type) ? numberOrNull(values.value) : null,
    buyQty: isBuyGet ? numberOrNull(values.buyQty) : null,
    getQty: isBuyGet ? numberOrNull(values.getQty) : null,
    rewardValidityDays: isBuyGet ? numberOrNull(values.rewardValidityDays) : null,
    startsAt: textOrNull(values.startsAt),
    endsAt: textOrNull(values.endsAt),
    isActive: values.isActive,
    allBranches: values.allBranches,
    branchIds: values.allBranches ? [] : values.branchIds,
    categoryIds: rules.categories ? values.categoryIds : [],
    serviceIds: rules.services ? values.serviceIds : [],
    packageIds: rules.packages ? values.packageIds : [],
  };
};

interface UseOfferFormParams {
  /** Edit mode when set. */
  offer?: Offer;
}

/** Add / edit an offer: type-dependent fields, period, branches, targets and submit. */
export default function useOfferForm({ offer }: UseOfferFormParams) {
  const router = useRouter();
  const [createOffer, { isLoading: isCreating }] = useCreateOfferMutation();
  const [updateOffer, { isLoading: isUpdating }] = useUpdateOfferMutation();

  const form = useForm<OfferFormValues>({ defaultValues: EMPTY_VALUES });
  const { control } = form;
  const type = useWatch({ control, name: 'type' });
  const allBranches = useWatch({ control, name: 'allBranches' });
  const startsAt = useWatch({ control, name: 'startsAt' });
  const endsAt = useWatch({ control, name: 'endsAt' });

  useEffect(() => {
    if (offer) form.reset(toValues(offer));
  }, [offer, form]);

  const submit = form.handleSubmit(async (values) => {
    const body = toBody(values);
    if (!body.categoryIds.length && !body.serviceIds.length && !body.packageIds.length) {
      form.setError('root', { message: 'OFFER_TARGETS_REQUIRED' });
      return;
    }
    if (body.startsAt && body.endsAt && body.endsAt < body.startsAt) {
      form.setError('endsAt', { message: 'OFFER_END_BEFORE_START' });
      return;
    }
    try {
      if (offer) {
        await updateOffer({ id: offer.id, body }).unwrap();
        showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
      } else {
        await createOffer(body).unwrap();
        showSuccessMsg({ msg: t('OFFER_ADDED') });
      }
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return {
    control,
    submit,
    isSubmitting: isCreating || isUpdating,
    type,
    allBranches,
    startsAt,
    endsAt,
    targetsError: form.formState.errors.root?.message,
    clearTargetsError: () => form.clearErrors('root'),
    clearDates: () => {
      form.setValue('startsAt', null);
      form.setValue('endsAt', null);
    },
  };
}
