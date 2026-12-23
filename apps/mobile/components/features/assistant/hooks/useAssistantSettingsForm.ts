import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { t } from 'i18next';
import { AlertVariable, StaffAssistantSettings } from '@/apis/services/assistant/types';
import { useUpdateStaffAssistantSettingsMutation } from '@/apis/services/assistant';
import showSuccessMsg from '@/utils/showSuccessMsg';

export interface AssistantSettingsFormValues {
  enabled: boolean;
  batchMinutes: number;
  alertTemplateName: string;
  alertTemplateLanguage: string;
  alertVariableMap: AlertVariable[];
}

/** Assistant on/off, alert batching and the official-number alert template. */
export default function useAssistantSettingsForm(settings: StaffAssistantSettings | undefined) {
  const [updateSettings, { isLoading }] = useUpdateStaffAssistantSettingsMutation();

  const form = useForm<AssistantSettingsFormValues>({
    defaultValues: {
      enabled: false,
      batchMinutes: 5,
      alertTemplateName: '',
      alertTemplateLanguage: '',
      alertVariableMap: [],
    },
  });

  useEffect(() => {
    if (!settings) return;
    form.reset({
      enabled: settings.enabled,
      batchMinutes: settings.batchMinutes,
      alertTemplateName: settings.alertTemplateName ?? '',
      alertTemplateLanguage: settings.alertTemplateLanguage ?? '',
      alertVariableMap: settings.alertVariableMap,
    });
  }, [settings, form]);

  const submit = form.handleSubmit(async (values) => {
    const templateName = values.alertTemplateName.trim();
    try {
      await updateSettings({
        enabled: values.enabled,
        batchMinutes: values.batchMinutes,
        alertTemplateName: templateName || null,
        alertTemplateLanguage: templateName ? values.alertTemplateLanguage || null : null,
        alertVariableMap: templateName
          ? values.alertVariableMap.filter((row) => row.variable.trim())
          : [],
      }).unwrap();
      showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return { control: form.control, submit, isSubmitting: isLoading };
}
