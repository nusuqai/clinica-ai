import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { ID } from '@/apis/@types/common';
import { PatientDetail } from '@/apis/services/patients/types';
import { useCreatePatientMutation, useUpdatePatientMutation } from '@/apis/services/patients';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { t } from 'i18next';

export interface PatientFormValues {
  fullName: string;
  phone: string;
  email: string;
}

interface UsePatientFormParams {
  /** Edit mode when set. */
  patient?: PatientDetail;
}

/** Create / edit patient: form state, submit and navigation after save. */
export default function usePatientForm({ patient }: UsePatientFormParams) {
  const router = useRouter();
  const [createPatient, { isLoading: isCreating }] = useCreatePatientMutation();
  const [updatePatient, { isLoading: isUpdating }] = useUpdatePatientMutation();

  const form = useForm<PatientFormValues>({
    defaultValues: { fullName: '', phone: '', email: '' },
  });

  useEffect(() => {
    if (patient) {
      form.reset({
        fullName: patient.fullName,
        phone: patient.phone ?? '',
        email: patient.email ?? '',
      });
    }
  }, [patient, form]);

  const submit = form.handleSubmit(async (values) => {
    const email = values.email.trim() || undefined;
    try {
      if (patient) {
        await updatePatient({
          id: patient.id,
          body: {
            fullName: values.fullName.trim(),
            phone: values.phone.trim(),
            email: email ?? null,
          },
        }).unwrap();
        showSuccessMsg({ msg: t('PATIENT_UPDATED') });
        router.back();
        return;
      }
      const result = await createPatient({
        fullName: values.fullName.trim(),
        phone: values.phone.trim(),
        email,
      }).unwrap();
      router.replace({
        pathname: '/patients/[id]',
        params: { id: result.patient.id as ID, outcome: result.outcome },
      });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return {
    control: form.control,
    submit,
    isSubmitting: isCreating || isUpdating,
    /** Changing the email of an activated account needs a confirmation. */
    isEmailChangeOfActiveAccount: (email: string) =>
      !!patient?.hasAccount && !!patient.email && email.trim() !== patient.email,
  };
}
