import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { DoctorSex, DoctorTitle, ID } from '@/apis/@types/common';
import { DoctorBody, DoctorDetail } from '@/apis/services/doctors/types';
import { useCreateDoctorMutation, useUpdateDoctorMutation } from '@/apis/services/doctors';
import { useCreateSpecialtyMutation } from '@/apis/services/specialties';
import { showInput } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';

export interface DoctorFormValues {
  fullName: string;
  title: DoctorTitle | '';
  sex: DoctorSex | '';
  specialtyId: ID | '';
  yearsOfExperience: string;
  requiresAdvanceBooking: boolean;
  acceptsChildren: boolean;
  qualifications: string;
  expertiseAreas: string;
  bio: string;
  branchIds: ID[];
}

const EMPTY_VALUES: DoctorFormValues = {
  fullName: '',
  title: '',
  sex: '',
  specialtyId: '',
  yearsOfExperience: '',
  requiresAdvanceBooking: false,
  acceptsChildren: true,
  qualifications: '',
  expertiseAreas: '',
  bio: '',
  branchIds: [],
};

const orNull = (value: string) => value.trim() || null;

const toBody = (values: DoctorFormValues): DoctorBody => {
  const years = parseInt(values.yearsOfExperience, 10);
  return {
    fullName: values.fullName.trim(),
    title: values.title || null,
    sex: values.sex || null,
    specialtyId: values.specialtyId || null,
    yearsOfExperience: Number.isNaN(years) ? null : years,
    requiresAdvanceBooking: values.requiresAdvanceBooking,
    acceptsChildren: values.acceptsChildren,
    qualifications: orNull(values.qualifications),
    expertiseAreas: orNull(values.expertiseAreas),
    bio: orNull(values.bio),
    branchIds: values.branchIds,
  };
};

interface UseDoctorFormParams {
  /** Edit mode when set. */
  doctor?: DoctorDetail;
}

/** Add / edit doctor: form state, inline specialty creation, submit and navigation. */
export default function useDoctorForm({ doctor }: UseDoctorFormParams) {
  const router = useRouter();
  const [createDoctor, { isLoading: isCreating }] = useCreateDoctorMutation();
  const [updateDoctor, { isLoading: isUpdating }] = useUpdateDoctorMutation();
  const [createSpecialty, { isLoading: isCreatingSpecialty }] = useCreateSpecialtyMutation();

  const form = useForm<DoctorFormValues>({ defaultValues: EMPTY_VALUES });

  useEffect(() => {
    if (!doctor) return;
    form.reset({
      fullName: doctor.fullName,
      title: doctor.title ?? '',
      sex: doctor.sex ?? '',
      specialtyId: doctor.specialtyId ?? '',
      yearsOfExperience: doctor.yearsOfExperience !== null ? String(doctor.yearsOfExperience) : '',
      requiresAdvanceBooking: doctor.requiresAdvanceBooking,
      acceptsChildren: doctor.acceptsChildren,
      qualifications: doctor.qualifications ?? '',
      expertiseAreas: doctor.expertiseAreas ?? '',
      bio: doctor.bio ?? '',
      branchIds: doctor.branchIds,
    });
  }, [doctor, form]);

  /** "New specialty…": ask for a name, create it and select it. */
  const addSpecialty = async () => {
    const name = await showInput({
      title: 'DOCTORS_NEW_SPECIALTY',
      label: 'SPECIALTIES_NAME',
      isRequired: true,
      confirmTitle: 'ADD',
    });
    if (!name?.trim()) return;
    try {
      const specialty = await createSpecialty({ name: name.trim() }).unwrap();
      form.setValue('specialtyId', specialty.id, { shouldDirty: true });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const toggleBranch = (branchId: ID) => {
    const current = form.getValues('branchIds');
    form.setValue(
      'branchIds',
      current.includes(branchId) ? current.filter((id) => id !== branchId) : [...current, branchId],
      { shouldDirty: true }
    );
  };

  const submit = form.handleSubmit(async (values) => {
    try {
      if (doctor) {
        await updateDoctor({ id: doctor.id, body: toBody(values) }).unwrap();
        showSuccessMsg({ msg: t('DOCTORS_UPDATED') });
        router.back();
        return;
      }
      const created = await createDoctor(toBody(values)).unwrap();
      showSuccessMsg({ msg: t('DOCTORS_CREATED') });
      // Next step: the rules tab, so the new doctor becomes bookable.
      router.replace({
        pathname: '/doctors/[id]',
        params: { id: created.id, tab: 'rules', isNew: '1' },
      });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return {
    control: form.control,
    submit,
    addSpecialty,
    toggleBranch,
    isCreatingSpecialty,
    isSubmitting: isCreating || isUpdating,
  };
}
