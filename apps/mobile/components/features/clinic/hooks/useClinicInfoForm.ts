import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { t } from 'i18next';
import { ClinicInfo, ClinicSocial } from '@/apis/services/clinic/types';
import { PhoneEntry } from '@/apis/@types/common';
import { useUpdateClinicInfoMutation } from '@/apis/services/clinic';
import { cleanPhones } from '@/components/features/branches';
import showSuccessMsg from '@/utils/showSuccessMsg';

export interface ClinicInfoFormValues {
  name: string;
  description: string;
  phones: PhoneEntry[];
  socials: ClinicSocial[];
}

/** Clinic name, description, phones and socials ("حفظ التغييرات"). */
export default function useClinicInfoForm({ clinic }: { clinic?: ClinicInfo }) {
  const [updateClinic, { isLoading }] = useUpdateClinicInfoMutation();
  const form = useForm<ClinicInfoFormValues>({
    defaultValues: { name: '', description: '', phones: [], socials: [] },
  });

  useEffect(() => {
    if (!clinic) return;
    form.reset({
      name: clinic.name,
      description: clinic.description ?? '',
      phones: clinic.phones,
      socials: clinic.socials,
    });
  }, [clinic, form]);

  const submit = form.handleSubmit(async (values) => {
    try {
      await updateClinic({
        name: values.name.trim(),
        description: values.description.trim() || null,
        phones: cleanPhones(values.phones),
        socials: values.socials.map((social) => ({ ...social, url: social.url.trim() })),
      }).unwrap();
      showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return { control: form.control, submit, isSubmitting: isLoading };
}
