import { useCallback, useState } from 'react';
import { t } from 'i18next';
import { DataReportCoverage, ID } from '@/apis/@types/common';
import { DataReportSettings } from '@/apis/services/reports/types';
import {
  useGetDataReportSettingsQuery,
  useUpdateDataReportSettingsMutation,
} from '@/apis/services/reports';
import showSuccessMsg from '@/utils/showSuccessMsg';

export interface DataReportFormValues {
  enabled: boolean;
  /** "HH:mm" */
  sendTime: string;
  coverage: DataReportCoverage;
  recipientIds: ID[];
}

const pad = (value: number) => String(value).padStart(2, '0');

export const minuteToTime = (minute: number) =>
  `${pad(Math.floor(minute / 60) % 24)}:${pad(minute % 60)}`;

export const timeToMinute = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
};

/** Daily WhatsApp data report: loads the settings, keeps the edits, saves them. */
export default function useDataReportSettingsForm({ skip }: { skip?: boolean }) {
  const query = useGetDataReportSettingsQuery(undefined, { skip });
  const [update, { isLoading: isSaving }] = useUpdateDataReportSettingsMutation();
  const [values, setValues] = useState<DataReportFormValues>({
    enabled: false,
    sendTime: '21:00',
    coverage: 'TODAY',
    recipientIds: [],
  });

  const [syncedData, setSyncedData] = useState<DataReportSettings>();

  // Reset the local edits whenever fresh settings arrive (adjusting state while rendering).
  if (query.data && query.data !== syncedData) {
    setSyncedData(query.data);
    setValues({
      enabled: query.data.enabled,
      sendTime: minuteToTime(query.data.sendMinute),
      coverage: query.data.coverage,
      recipientIds: query.data.recipients.map((recipient) => recipient.memberId),
    });
  }

  const setValue = useCallback(
    <K extends keyof DataReportFormValues>(key: K, value: DataReportFormValues[K]) =>
      setValues((current) => ({ ...current, [key]: value })),
    []
  );

  const toggleRecipient = useCallback(
    (id: ID) =>
      setValues((current) => ({
        ...current,
        recipientIds: current.recipientIds.includes(id)
          ? current.recipientIds.filter((item) => item !== id)
          : [...current.recipientIds, id],
      })),
    []
  );

  const isMissingRecipients = values.enabled && values.recipientIds.length === 0;

  const save = useCallback(async () => {
    if (isMissingRecipients) return;
    try {
      await update({
        enabled: values.enabled,
        sendMinute: timeToMinute(values.sendTime),
        coverage: values.coverage,
        recipientIds: values.recipientIds,
      }).unwrap();
      showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  }, [isMissingRecipients, update, values]);

  return {
    query,
    values,
    setValue,
    toggleRecipient,
    isMissingRecipients,
    save,
    isSaving,
  };
}
