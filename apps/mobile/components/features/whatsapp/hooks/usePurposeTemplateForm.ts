import { useCallback, useState } from 'react';
import { t } from 'i18next';
import { AppointmentTemplatePurpose } from '@/apis/@types/common';
import { AppointmentTemplate, ApprovedTemplate } from '@/apis/services/whatsapp/types';
import {
  useDeleteAppointmentTemplateMutation,
  useSaveAppointmentTemplateMutation,
} from '@/apis/services/whatsapp';
import { showConfirm } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { PURPOSE_META, UNIT_MINUTES } from '../meta';

export type AutomationMode = 'FREE_TEXT' | 'TEMPLATE';

interface UsePurposeTemplateFormParams {
  purpose: AppointmentTemplatePurpose;
  template: AppointmentTemplate | null;
  mode: AutomationMode;
}

/** Edit state + save/unlink for one automated message purpose. */
export default function usePurposeTemplateForm({
  purpose,
  template,
  mode,
}: UsePurposeTemplateFormParams) {
  const meta = PURPOSE_META[purpose];
  const unitMinutes = UNIT_MINUTES[meta.unit];
  const [save, { isLoading: isSaving }] = useSaveAppointmentTemplateMutation();
  const [remove, { isLoading: isDeleting }] = useDeleteAppointmentTemplateMutation();

  const [enabled, setEnabled] = useState(false);
  const [timingText, setTimingText] = useState(String(meta.defaultValue));
  const [bodyText, setBodyText] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [languageCode, setLanguageCode] = useState('');
  const [variableMap, setVariableMap] = useState<string[]>([]);
  const [variableCount, setVariableCount] = useState(0);
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);

  const [syncedTemplate, setSyncedTemplate] = useState<AppointmentTemplate | null | undefined>();

  // Reset the local edits whenever the saved template changes (adjusting state while rendering).
  if (template !== syncedTemplate) {
    setSyncedTemplate(template);
    if (!template) {
      setEnabled(false);
      setTimingText(String(meta.defaultValue));
      setBodyText('');
      setTemplateName('');
      setLanguageCode('');
      setVariableMap([]);
      setVariableCount(0);
    } else {
      setEnabled(template.enabled);
      setTimingText(String(Math.round(template[meta.field] / unitMinutes)));
      setBodyText(template.templateName ? '' : template.bodyText);
      setTemplateName(template.templateName ?? '');
      setLanguageCode(template.languageCode ?? '');
      setVariableMap(template.variableMap);
      setVariableCount(template.variableMap.length);
    }
  }

  const chooseTemplate = useCallback((approved: ApprovedTemplate | null) => {
    setTemplateName(approved?.name ?? '');
    setLanguageCode(approved?.languageCode ?? '');
    setVariableCount(approved?.variableCount ?? 0);
    setVariableMap(Array.from({ length: approved?.variableCount ?? 0 }, () => ''));
  }, []);

  const setVariable = useCallback((index: number, token: string) => {
    setVariableMap((current) => {
      const next = [...current];
      next[index] = token;
      return next;
    });
  }, []);

  const timing = Number(timingText);
  const timingError =
    !/^\d+$/.test(timingText) || timing < meta.min ? 'WA_TIMING_INVALID' : undefined;
  const contentError =
    mode === 'FREE_TEXT'
      ? !bodyText.trim()
        ? 'WA_MESSAGE_REQUIRED'
        : undefined
      : !templateName
        ? 'WA_TEMPLATE_REQUIRED'
        : variableMap.slice(0, variableCount).some((token) => !token)
          ? 'WA_VARIABLES_REQUIRED'
          : undefined;

  const submit = useCallback(async () => {
    setHasTriedSubmit(true);
    if (timingError || contentError) return;
    try {
      await save({
        purpose,
        enabled,
        [meta.field]: timing * unitMinutes,
        ...(mode === 'FREE_TEXT'
          ? { bodyText: bodyText.trim() }
          : { templateName, languageCode, variableMap: variableMap.slice(0, variableCount) }),
      }).unwrap();
      showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  }, [
    bodyText,
    contentError,
    enabled,
    languageCode,
    meta.field,
    mode,
    purpose,
    save,
    templateName,
    timing,
    timingError,
    unitMinutes,
    variableCount,
    variableMap,
  ]);

  const unlink = useCallback(async () => {
    const { confirmed } = await showConfirm({
      title: 'WA_UNLINK_TEMPLATE_TITLE',
      description: 'WA_UNLINK_TEMPLATE_DESCRIPTION',
      confirmTitle: 'WA_UNLINK_TEMPLATE',
      isDestructive: true,
    });
    if (!confirmed) return;
    try {
      await remove(purpose).unwrap();
      showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  }, [purpose, remove]);

  return {
    meta,
    enabled,
    setEnabled,
    timingText,
    setTimingText: (text: string) => setTimingText(text.replace(/[^\d]/g, '')),
    timingError: hasTriedSubmit ? timingError : undefined,
    bodyText,
    setBodyText,
    templateName,
    chooseTemplate,
    variableMap,
    setVariable,
    contentError: hasTriedSubmit ? contentError : undefined,
    submit,
    unlink,
    isSaving,
    isDeleting,
  };
}
