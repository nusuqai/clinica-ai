import { useCallback, useState } from 'react';
import { t } from 'i18next';
import {
  AiSettings,
  DEBOUNCE_SECONDS_MAX,
  DEBOUNCE_SECONDS_MIN,
  UpdateAiSettingsBody,
} from '@/apis/services/ai/types';
import { useGetAiSettingsQuery, useUpdateAiSettingsMutation } from '@/apis/services/ai';
import showSuccessMsg from '@/utils/showSuccessMsg';

export type AiToggleKey = keyof Pick<
  AiSettings,
  'aiEnabled' | 'voiceReplyEnabled' | 'imageAnalysisEnabled' | 'imageAutoReplyEnabled'
>;

/** AI settings: switches save immediately, the reply delay saves with its own button. */
export default function useAiSettingsForm({ skip }: { skip?: boolean }) {
  const query = useGetAiSettingsQuery(undefined, { skip });
  const [update, { isLoading: isSaving }] = useUpdateAiSettingsMutation();
  const [toggles, setToggles] = useState<Record<AiToggleKey, boolean> | null>(null);
  const [debounceText, setDebounceText] = useState('');

  const [syncedData, setSyncedData] = useState<AiSettings>();

  // Reset the local edits whenever fresh settings arrive (adjusting state while rendering).
  if (query.data && query.data !== syncedData) {
    setSyncedData(query.data);
    setToggles({
      aiEnabled: query.data.aiEnabled,
      voiceReplyEnabled: query.data.voiceReplyEnabled,
      imageAnalysisEnabled: query.data.imageAnalysisEnabled,
      imageAutoReplyEnabled: query.data.imageAutoReplyEnabled,
    });
    setDebounceText(String(query.data.debounceSeconds));
  }

  const save = useCallback(
    async (body: UpdateAiSettingsBody) => {
      try {
        await update(body).unwrap();
        showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
        return true;
      } catch {
        // The error toast is shown by the API error middleware.
        return false;
      }
    },
    [update]
  );

  const setToggle = useCallback(
    async (key: AiToggleKey, value: boolean) => {
      if (!toggles) return;
      const previous = toggles;
      setToggles({ ...toggles, [key]: value });
      const isSaved = await save({ [key]: value });
      if (!isSaved) setToggles(previous);
    },
    [save, toggles]
  );

  const debounceSeconds = Number(debounceText);
  const isDebounceValid =
    /^\d+$/.test(debounceText) &&
    debounceSeconds >= DEBOUNCE_SECONDS_MIN &&
    debounceSeconds <= DEBOUNCE_SECONDS_MAX;
  const isDebounceDirty = !!query.data && debounceSeconds !== query.data.debounceSeconds;

  const stepDebounce = useCallback((delta: number) => {
    setDebounceText((current) => {
      const value = Number(current) || DEBOUNCE_SECONDS_MIN;
      const next = Math.min(Math.max(value + delta, DEBOUNCE_SECONDS_MIN), DEBOUNCE_SECONDS_MAX);
      return String(next);
    });
  }, []);

  const saveDebounce = useCallback(() => {
    if (isDebounceValid) save({ debounceSeconds });
  }, [debounceSeconds, isDebounceValid, save]);

  return {
    query,
    toggles,
    setToggle,
    debounceText,
    setDebounceText,
    stepDebounce,
    isDebounceValid,
    isDebounceDirty,
    saveDebounce,
    isSaving,
  };
}
