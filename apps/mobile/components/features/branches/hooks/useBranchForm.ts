import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { Branch, BranchBody, BranchHour } from '@/apis/services/branches/types';
import { PhoneEntry } from '@/apis/@types/common';
import { useCreateBranchMutation, useUpdateBranchMutation } from '@/apis/services/branches';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { cleanPhones } from '../components/PhonesEditor';

export interface BranchFormValues {
  name: string;
  address: string;
  mapsUrl: string;
  nearestLandmark: string;
  directions: string;
  hasParking: boolean;
  parkingInfo: string;
  phones: PhoneEntry[];
  hours: BranchHour[];
}

const EMPTY_VALUES: BranchFormValues = {
  name: '',
  address: '',
  mapsUrl: '',
  nearestLandmark: '',
  directions: '',
  hasParking: false,
  parkingInfo: '',
  phones: [],
  hours: [],
};

const orNull = (value: string) => value.trim() || null;

/** Add (`/branches/new`) or edit (`/branches/[id]`) a branch. */
export default function useBranchForm({ branch }: { branch?: Branch }) {
  const router = useRouter();
  const [createBranch, { isLoading: isCreating }] = useCreateBranchMutation();
  const [updateBranch, { isLoading: isUpdating }] = useUpdateBranchMutation();

  const form = useForm<BranchFormValues>({ defaultValues: EMPTY_VALUES });

  useEffect(() => {
    if (!branch) return;
    form.reset({
      name: branch.name,
      address: branch.address ?? '',
      mapsUrl: branch.mapsUrl ?? '',
      nearestLandmark: branch.nearestLandmark ?? '',
      directions: branch.directions ?? '',
      hasParking: branch.hasParking,
      parkingInfo: branch.parkingInfo ?? '',
      phones: branch.phones,
      hours: branch.hours,
    });
  }, [branch, form]);

  const submit = form.handleSubmit(async (values) => {
    const body: BranchBody = {
      name: values.name.trim(),
      address: orNull(values.address),
      mapsUrl: orNull(values.mapsUrl),
      nearestLandmark: orNull(values.nearestLandmark),
      directions: orNull(values.directions),
      hasParking: values.hasParking,
      parkingInfo: values.hasParking ? orNull(values.parkingInfo) : null,
      phones: cleanPhones(values.phones),
      hours: values.hours,
    };
    try {
      if (branch) {
        await updateBranch({ id: branch.id, body }).unwrap();
      } else {
        await createBranch(body).unwrap();
      }
      showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return {
    control: form.control,
    submit,
    isSubmitting: isCreating || isUpdating,
  };
}
