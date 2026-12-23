import { useMemo, useState } from 'react';
import { View } from 'react-native';
import dayjs from 'dayjs';
import { t } from 'i18next';
import { NoteVisibility } from '@/apis/@types/common';
import { useCreateReminderMutation } from '@/apis/services/inbox';
import {
  Button,
  ChipGroup,
  DateField,
  Input,
  SegmentedControl,
  Text,
} from '@/components/shared/ui';
import { formatDateTime } from '@/utils/format';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { VISIBILITY_OPTIONS } from '../../constants';
import useResetOnOpen from '../../hooks/useResetOnOpen';
import InboxSheet from '../InboxSheet';
import { ReminderPreset, ReminderSheetProps } from './types';
import styles from './styles';

const PRESETS: { value: ReminderPreset; label: string }[] = [
  { value: 'IN_1H', label: 'INBOX_REMIND_IN_1H' },
  { value: 'IN_3H', label: 'INBOX_REMIND_IN_3H' },
  { value: 'TOMORROW_9', label: 'INBOX_REMIND_TOMORROW_9' },
  { value: 'NEXT_WEEK', label: 'INBOX_REMIND_NEXT_WEEK' },
  { value: 'CUSTOM', label: 'INBOX_REMIND_CUSTOM' },
];

/** Due time of a preset, or the custom date + time. */
function resolveDueAt(preset: ReminderPreset, date: string | null, time: string | null) {
  const now = dayjs();
  switch (preset) {
    case 'IN_1H':
      return now.add(1, 'hour');
    case 'IN_3H':
      return now.add(3, 'hour');
    case 'TOMORROW_9':
      return now.add(1, 'day').hour(9).minute(0).second(0);
    case 'NEXT_WEEK':
      return now.add(1, 'week');
    default:
      if (!date || !time) return null;
      return dayjs(`${date} ${time}`, 'YYYY-MM-DD HH:mm');
  }
}

/** "Remind me to review" this conversation at a chosen time. */
export default function ReminderSheet({ isVisible, onClose, conversationId }: ReminderSheetProps) {
  const [preset, setPreset] = useState<ReminderPreset>('IN_1H');
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [visibility, setVisibility] = useState<NoteVisibility>('PRIVATE');
  const [createReminder, { isLoading }] = useCreateReminderMutation();

  useResetOnOpen(isVisible, () => {
    setPreset('IN_1H');
    setDate(null);
    setTime(null);
    setNote('');
    setVisibility('PRIVATE');
  });

  const dueAt = useMemo(() => resolveDueAt(preset, date, time), [preset, date, time]);
  const isPast = !!dueAt && dueAt.isBefore(dayjs());

  const submit = async () => {
    if (!dueAt || isPast) return;
    try {
      await createReminder({
        conversationId,
        dueAt: dueAt.toISOString(),
        note: note.trim() || undefined,
        visibility,
      }).unwrap();
      showSuccessMsg({ msg: t('INBOX_REMINDER_SAVED') });
      onClose();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <InboxSheet
      isVisible={isVisible}
      onClose={onClose}
      title="INBOX_REMIND_TO_REVIEW"
      footer={
        <Button
          title="SAVE"
          isFullWidth
          isLoading={isLoading}
          disabled={!dueAt || isPast}
          onPress={() => void submit()}
        />
      }
    >
      <View style={styles.section}>
        <Text variant="sm" color="body">
          INBOX_REMIND_WHEN
        </Text>
        <ChipGroup options={PRESETS} value={preset} onChange={setPreset} isScrollable={false} />
        {preset === 'CUSTOM' && (
          <View style={styles.customRow}>
            <View style={styles.customField}>
              <DateField label="DATE" value={date} onChange={setDate} minimumDate={new Date()} />
            </View>
            <View style={styles.customField}>
              <DateField label="TIME" mode="time" value={time} onChange={setTime} />
            </View>
          </View>
        )}
        {!!dueAt && (
          <Text variant="xsm" color={isPast ? 'danger' : 'caption'} autoTranslate={false}>
            {isPast
              ? t('INBOX_REMINDER_IN_PAST')
              : `${t('INBOX_REMINDER_AT')} ${formatDateTime(dueAt.toDate())}`}
          </Text>
        )}
      </View>
      <Input
        label="NOTES"
        placeholder="INBOX_REMINDER_NOTE_PLACEHOLDER"
        isOptional
        multiline
        value={note}
        onChange={setNote}
        inputStyle={styles.multiline}
      />
      <View style={styles.section}>
        <Text variant="sm" color="body">
          INBOX_VISIBILITY
        </Text>
        <SegmentedControl
          options={VISIBILITY_OPTIONS}
          value={visibility}
          onChange={setVisibility}
        />
      </View>
    </InboxSheet>
  );
}
