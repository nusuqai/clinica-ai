import { useEffect } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { Service, ServiceBody } from '@/apis/services/catalog/types';
import { PricingType, ServiceKind } from '@/apis/@types/common';
import { useCreateServiceMutation, useUpdateServiceMutation } from '@/apis/services/catalog';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { BranchPriceValue } from '../components/BranchPricesField/types';
import { moneyOrNull, numberOrNull, textOrNull, toInput } from '../utils';

export interface ServiceFormValues {
  name: string;
  categoryId: string;
  kind: ServiceKind;
  pricingType: PricingType;
  price: string;
  unitLabel: string;
  minQuantity: string;
  priceMin: string;
  priceMax: string;
  tiers: { minQty: string; maxQty: string; price: string }[];
  durationMin: string;
  bookable: boolean;
  allBranches: boolean;
  branches: BranchPriceValue[];
  providers: { doctorId: string; price: string; durationMin: string }[];
  preCheckServiceId: string;
  preCheckFeeDeducted: boolean;
  description: string;
  prepInstructions: string;
  /** One checklist item per line (operations only). */
  operationChecklist: string;
  postOpInstructions: string;
  agentNotes: string;
}

const EMPTY_VALUES: ServiceFormValues = {
  name: '',
  categoryId: '',
  kind: 'CONSULTATION',
  pricingType: 'FIXED',
  price: '',
  unitLabel: '',
  minQuantity: '',
  priceMin: '',
  priceMax: '',
  tiers: [],
  durationMin: '',
  bookable: true,
  allBranches: true,
  branches: [],
  providers: [],
  preCheckServiceId: '',
  preCheckFeeDeducted: false,
  description: '',
  prepInstructions: '',
  operationChecklist: '',
  postOpInstructions: '',
  agentNotes: '',
};

const toValues = (service: Service): ServiceFormValues => ({
  name: service.name,
  categoryId: service.categoryId,
  kind: service.kind,
  pricingType: service.pricingType,
  price: toInput(service.price),
  unitLabel: service.unitLabel ?? '',
  minQuantity: toInput(service.minQuantity),
  priceMin: toInput(service.priceMin),
  priceMax: toInput(service.priceMax),
  tiers: service.tiers.map((tier) => ({
    minQty: toInput(tier.minQty),
    maxQty: toInput(tier.maxQty),
    price: toInput(tier.price),
  })),
  durationMin: toInput(service.durationMin),
  bookable: service.bookable,
  allBranches: service.allBranches,
  branches: service.branches.map((branch) => ({
    branchId: branch.branchId,
    price: toInput(branch.price),
  })),
  providers: service.providers.map((provider) => ({
    doctorId: provider.doctorId,
    price: toInput(provider.price),
    durationMin: toInput(provider.durationMin),
  })),
  preCheckServiceId: service.preCheckServiceId ?? '',
  preCheckFeeDeducted: service.preCheckFeeDeducted,
  description: service.description ?? '',
  prepInstructions: service.prepInstructions ?? '',
  operationChecklist: service.operationChecklist.join('\n'),
  postOpInstructions: service.postOpInstructions ?? '',
  agentNotes: service.agentNotes ?? '',
});

/** Only the fields that apply to the chosen kind / pricing type are sent. */
const toBody = (values: ServiceFormValues): ServiceBody => {
  const { pricingType, kind } = values;
  const isOperation = kind === 'OPERATION';
  const hasPrice = pricingType === 'FIXED' || pricingType === 'PER_UNIT';
  return {
    name: values.name.trim(),
    categoryId: values.categoryId,
    kind,
    pricingType,
    price: hasPrice ? moneyOrNull(values.price) : null,
    unitLabel: pricingType === 'PER_UNIT' ? textOrNull(values.unitLabel) : null,
    minQuantity: pricingType === 'PER_UNIT' ? numberOrNull(values.minQuantity) : null,
    priceMin: pricingType === 'STARTING_FROM' ? moneyOrNull(values.priceMin) : null,
    priceMax: pricingType === 'STARTING_FROM' ? moneyOrNull(values.priceMax) : null,
    tiers:
      pricingType === 'TIERED'
        ? values.tiers.map((tier) => ({
            minQty: numberOrNull(tier.minQty) ?? 1,
            maxQty: numberOrNull(tier.maxQty),
            price: moneyOrNull(tier.price) ?? '0',
          }))
        : [],
    durationMin: numberOrNull(values.durationMin),
    // Operations are never booked directly: the team schedules them.
    bookable: isOperation ? false : values.bookable,
    allBranches: values.allBranches,
    branches: values.branches
      .filter((branch) => !values.allBranches || !!branch.price.trim())
      .map((branch) => ({ branchId: branch.branchId, price: moneyOrNull(branch.price) })),
    providers: values.providers.map((provider) => ({
      doctorId: provider.doctorId,
      price: moneyOrNull(provider.price),
      durationMin: numberOrNull(provider.durationMin),
    })),
    preCheckServiceId: values.preCheckServiceId || null,
    preCheckFeeDeducted: !!values.preCheckServiceId && values.preCheckFeeDeducted,
    description: textOrNull(values.description),
    prepInstructions: textOrNull(values.prepInstructions),
    operationChecklist: isOperation
      ? values.operationChecklist
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
      : [],
    postOpInstructions: isOperation ? textOrNull(values.postOpInstructions) : null,
    agentNotes: textOrNull(values.agentNotes),
  };
};

interface UseServiceFormParams {
  /** Edit mode when set. */
  service?: Service;
}

/** Add / edit a service: form state, dynamic rows (tiers, providers) and submit. */
export default function useServiceForm({ service }: UseServiceFormParams) {
  const router = useRouter();
  const [createService, { isLoading: isCreating }] = useCreateServiceMutation();
  const [updateService, { isLoading: isUpdating }] = useUpdateServiceMutation();

  const form = useForm<ServiceFormValues>({ defaultValues: EMPTY_VALUES });
  const { control } = form;
  const tiers = useFieldArray({ control, name: 'tiers' });
  const providers = useFieldArray({ control, name: 'providers' });

  const kind = useWatch({ control, name: 'kind' });
  const pricingType = useWatch({ control, name: 'pricingType' });
  const allBranches = useWatch({ control, name: 'allBranches' });
  const preCheckServiceId = useWatch({ control, name: 'preCheckServiceId' });
  const selectedProviders = useWatch({ control, name: 'providers' });

  useEffect(() => {
    if (service) form.reset(toValues(service));
  }, [service, form]);

  const submit = form.handleSubmit(async (values) => {
    const body = toBody(values);
    try {
      if (service) {
        await updateService({ id: service.id, body }).unwrap();
        showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
      } else {
        await createService(body).unwrap();
        showSuccessMsg({ msg: t('CATALOG_SERVICE_ADDED') });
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
    kind,
    pricingType,
    allBranches,
    preCheckServiceId,
    selectedProviders,
    tiers,
    providers,
  };
}
