import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { BranchOption } from '@/apis/services/lookups/types';
import { useSellPackageMutation } from '@/apis/services/patientPackages';
import showSuccessMsg from '@/utils/showSuccessMsg';

export interface SellPackageFormValues {
  branchId: string;
  packageId: string;
  isPaid: boolean;
  note: string;
}

interface UseSellPackageFormParams {
  patientId: string;
  branches: BranchOption[] | undefined;
}

/** Sell a package to a patient: branch, package, paid-now flag and note. */
export default function useSellPackageForm({ patientId, branches }: UseSellPackageFormParams) {
  const router = useRouter();
  const [sellPackage, { isLoading }] = useSellPackageMutation();
  const form = useForm<SellPackageFormValues>({
    defaultValues: { branchId: '', packageId: '', isPaid: true, note: '' },
  });
  const { control, getValues, setValue } = form;
  const branchId = useWatch({ control, name: 'branchId' });
  const packageId = useWatch({ control, name: 'packageId' });

  // Start on the main branch (or the only one).
  useEffect(() => {
    if (!branches?.length || getValues('branchId')) return;
    const main = branches.find((branch) => branch.isMain) ?? branches[0];
    setValue('branchId', main.id);
  }, [branches, getValues, setValue]);

  const submit = form.handleSubmit(async (values) => {
    try {
      const result = await sellPackage({
        patientId,
        packageId: values.packageId,
        branchId: values.branchId,
        isPaid: values.isPaid,
        note: values.note.trim() || undefined,
      }).unwrap();
      showSuccessMsg({ msg: t('PP_SOLD') });
      router.replace({ pathname: '/patient-packages/[id]', params: { id: result.id } });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return {
    control,
    submit,
    isSubmitting: isLoading,
    branchId,
    packageId,
    /** Packages differ per branch: clear the choice when the branch changes. */
    resetPackage: () => setValue('packageId', ''),
  };
}
