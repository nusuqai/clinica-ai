import { useEffect } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { Package, PackageBody } from '@/apis/services/catalog/types';
import { CreditType } from '@/apis/@types/common';
import { useCreatePackageMutation, useUpdatePackageMutation } from '@/apis/services/catalog';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { BranchPriceValue } from '../components/BranchPricesField/types';
import { moneyOrNull, numberOrNull, textOrNull, toInput } from '../utils';

export type PackageCoverage = 'CATEGORY' | 'SERVICES';

export interface PackageItemValues {
  creditType: CreditType;
  quantity: string;
  coverage: PackageCoverage;
  categoryId: string;
  serviceIds: string[];
}

export interface PackageFormValues {
  name: string;
  categoryId: string;
  price: string;
  validityDays: string;
  items: PackageItemValues[];
  allBranches: boolean;
  branches: BranchPriceValue[];
  description: string;
  terms: string;
  agentNotes: string;
}

export const EMPTY_PACKAGE_ITEM: PackageItemValues = {
  creditType: 'SESSIONS',
  quantity: '',
  coverage: 'SERVICES',
  categoryId: '',
  serviceIds: [],
};

const EMPTY_VALUES: PackageFormValues = {
  name: '',
  categoryId: '',
  price: '',
  validityDays: '90',
  items: [EMPTY_PACKAGE_ITEM],
  allBranches: true,
  branches: [],
  description: '',
  terms: '',
  agentNotes: '',
};

const toValues = (pkg: Package): PackageFormValues => ({
  name: pkg.name,
  categoryId: pkg.categoryId,
  price: toInput(pkg.price),
  validityDays: toInput(pkg.validityDays),
  items: pkg.items.map((item) => ({
    creditType: item.creditType,
    quantity: toInput(item.quantity),
    coverage: item.categoryId ? 'CATEGORY' : 'SERVICES',
    categoryId: item.categoryId ?? '',
    serviceIds: item.serviceIds,
  })),
  allBranches: pkg.allBranches,
  branches: pkg.branches.map((branch) => ({
    branchId: branch.branchId,
    price: toInput(branch.price),
  })),
  description: pkg.description ?? '',
  terms: pkg.terms ?? '',
  agentNotes: pkg.agentNotes ?? '',
});

const toBody = (values: PackageFormValues): PackageBody => ({
  name: values.name.trim(),
  categoryId: values.categoryId,
  price: moneyOrNull(values.price) ?? '0',
  validityDays: numberOrNull(values.validityDays) ?? 0,
  items: values.items.map((item) => ({
    creditType: item.creditType,
    quantity: numberOrNull(item.quantity) ?? 0,
    categoryId: item.coverage === 'CATEGORY' ? item.categoryId : null,
    serviceIds: item.coverage === 'SERVICES' ? item.serviceIds : [],
  })),
  allBranches: values.allBranches,
  branches: values.branches
    .filter((branch) => !values.allBranches || !!branch.price.trim())
    .map((branch) => ({ branchId: branch.branchId, price: moneyOrNull(branch.price) })),
  description: textOrNull(values.description),
  terms: textOrNull(values.terms),
  agentNotes: textOrNull(values.agentNotes),
});

interface UsePackageFormParams {
  /** Edit mode when set. */
  pkg?: Package;
}

/** Add / edit a package: credit lines, validity, branches and submit. */
export default function usePackageForm({ pkg }: UsePackageFormParams) {
  const router = useRouter();
  const [createPackage, { isLoading: isCreating }] = useCreatePackageMutation();
  const [updatePackage, { isLoading: isUpdating }] = useUpdatePackageMutation();

  const form = useForm<PackageFormValues>({ defaultValues: EMPTY_VALUES });
  const { control } = form;
  const items = useFieldArray({ control, name: 'items' });
  const allBranches = useWatch({ control, name: 'allBranches' });
  const itemValues = useWatch({ control, name: 'items' });

  useEffect(() => {
    if (pkg) form.reset(toValues(pkg));
  }, [pkg, form]);

  const submit = form.handleSubmit(async (values) => {
    const body = toBody(values);
    try {
      if (pkg) {
        await updatePackage({ id: pkg.id, body }).unwrap();
        showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
      } else {
        await createPackage(body).unwrap();
        showSuccessMsg({ msg: t('PKG_ADDED') });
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
    allBranches,
    items,
    itemValues: itemValues ?? [],
  };
}
