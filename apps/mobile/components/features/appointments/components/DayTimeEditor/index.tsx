import { useState } from 'react';
import { View } from 'react-native';
import dayjs from 'dayjs';
import { t } from 'i18next';
import {
  useMoveAppointmentMutation,
  useUpdateScheduledTimeMutation,
} from '@/apis/services/appointments';
import { Button, DateField, Icon, Text } from '@/components/shared/ui';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { DayTimeEditorProps } from './types';
import styles from './styles';

/** DAY_ONLY visits: set / update / clear the time, or move the visit to another day. */
export default function DayTimeEditor({ appointmentId, scheduledTime }: DayTimeEditorProps) {
  const [time, setTime] = useState<string | null>(scheduledTime);
  const [isMoveOpen, setIsMoveOpen] = useState(false);
  const [newDate, setNewDate] = useState<string | null>(null);
  const [updateTime, { isLoading: isSavingTime }] = useUpdateScheduledTimeMutation();
  const [moveAppointment, { isLoading: isMoving }] = useMoveAppointmentMutation();

  // Follow the saved time when it changes on the server.
  const [syncedTime, setSyncedTime] = useState(scheduledTime);
  if (scheduledTime !== syncedTime) {
    setSyncedTime(scheduledTime);
    setTime(scheduledTime);
  }

  const saveTime = async (value: string | null) => {
    try {
      await updateTime({ id: appointmentId, scheduledTime: value }).unwrap();
      showSuccessMsg({ msg: t(value ? 'APPT_TIME_SAVED' : 'APPT_TIME_CLEARED') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const move = async () => {
    if (!newDate) return;
    try {
      await moveAppointment({ id: appointmentId, body: { date: newDate } }).unwrap();
      showSuccessMsg({ msg: t('APPT_MOVED') });
      setIsMoveOpen(false);
      setNewDate(null);
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <View style={styles.container}>
      <DateField
        mode="time"
        label="APPT_VISIT_TIME"
        placeholder="APPT_NO_TIME_SET"
        value={time}
        onChange={setTime}
      />
      <View style={styles.buttons}>
        <Button
          size="sm"
          title={scheduledTime ? 'APPT_UPDATE_TIME' : 'APPT_SAVE_TIME'}
          disabled={!time || time === scheduledTime}
          isLoading={isSavingTime}
          onPress={() => saveTime(time)}
        />
        {!!scheduledTime && (
          <Button
            size="sm"
            variant="ghost"
            title="APPT_CLEAR_TIME"
            disabled={isSavingTime}
            onPress={() => saveTime(null)}
          />
        )}
        <Button
          size="sm"
          variant="outlined"
          title="APPT_MOVE"
          prefix={<Icon name="calendarDays" size={16} color="primary" />}
          onPress={() => setIsMoveOpen((isOpen) => !isOpen)}
        />
      </View>
      {isMoveOpen && (
        <View style={styles.move}>
          <Text variant="sm" color="caption">
            APPT_MOVE_HINT
          </Text>
          <DateField
            label="APPT_NEW_DAY"
            value={newDate}
            minimumDate={dayjs().startOf('day').toDate()}
            onChange={setNewDate}
          />
          <Button
            size="sm"
            title="APPT_MOVE_CONFIRM"
            disabled={!newDate}
            isLoading={isMoving}
            onPress={() => move()}
          />
        </View>
      )}
    </View>
  );
}
