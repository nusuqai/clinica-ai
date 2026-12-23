import { useState } from 'react';
import { Modal, Platform, Pressable, TouchableOpacity, View } from 'react-native';
import DateTimePicker, {
  DateTimePickerAndroid,
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import Text from '@/components/shared/ui/Text/Base';
import Icon from '@/components/shared/ui/Icon';
import Button from '@/components/shared/ui/Button';
import { formatDate, formatTime } from '@/utils/format';
import { DateFieldProps } from './types';
import styles from './styles';

const toDate = (value: string | null | undefined, mode: 'date' | 'time') => {
  if (!value) return new Date();
  if (mode === 'time') {
    const [hours, minutes] = value.split(':').map(Number);
    return dayjs()
      .hour(hours || 0)
      .minute(minutes || 0)
      .second(0)
      .toDate();
  }
  return dayjs(value).toDate();
};

const fromDate = (date: Date, mode: 'date' | 'time') =>
  mode === 'time' ? dayjs(date).format('HH:mm') : dayjs(date).format('YYYY-MM-DD');

/** Date or time field that opens the native picker. Values are plain strings. */
export default function DateField({
  value,
  onChange,
  mode = 'date',
  label,
  placeholder = mode === 'time' ? 'PICK_TIME' : 'PICK_DATE',
  error,
  isOptional,
  isClearable = false,
  minimumDate,
  maximumDate,
  disabled,
}: DateFieldProps) {
  const { i18n } = useTranslation();
  const [iosDraft, setIosDraft] = useState<Date | null>(null);

  const open = () => {
    if (disabled) return;
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: toDate(value, mode),
        mode,
        is24Hour: false,
        minimumDate,
        maximumDate,
        onChange: (event: DateTimePickerEvent, date?: Date) => {
          if (event.type === 'set' && date) onChange(fromDate(date, mode));
        },
      });
      return;
    }
    setIosDraft(toDate(value, mode));
  };

  const displayValue = value ? (mode === 'time' ? formatTime(value) : formatDate(value)) : null;

  return (
    <View style={styles.container}>
      {!!label && (
        <View style={styles.labelRow}>
          <Text variant="sm" color="body">
            {label}
          </Text>
          {isOptional && (
            <Text variant="sm" color="caption">
              OPTIONAL
            </Text>
          )}
        </View>
      )}
      <Pressable
        style={[styles.field, !!error && styles.fieldError, disabled && styles.fieldDisabled]}
        onPress={open}
        accessibilityRole="button"
      >
        <Icon name={mode === 'time' ? 'clock' : 'calendarDays'} size={18} color="caption" />
        <Text
          variant="md"
          color={displayValue ? 'heading' : 'caption'}
          autoTranslate={!displayValue}
          style={styles.value}
        >
          {displayValue ?? placeholder}
        </Text>
        {isClearable && !!value && (
          <TouchableOpacity onPress={() => onChange(null)} hitSlop={8}>
            <Icon name="closeIcon" size={16} color="caption" />
          </TouchableOpacity>
        )}
      </Pressable>
      {!!error && (
        <Text variant="xsm" color="danger">
          {error}
        </Text>
      )}

      {Platform.OS === 'ios' && (
        <Modal visible={!!iosDraft} transparent animationType="fade">
          <Pressable style={styles.backdrop} onPress={() => setIosDraft(null)}>
            <Pressable style={styles.sheet}>
              {!!iosDraft && (
                <DateTimePicker
                  value={iosDraft}
                  mode={mode}
                  display="spinner"
                  locale={i18n.language}
                  minimumDate={minimumDate}
                  maximumDate={maximumDate}
                  onChange={(_event, date) => date && setIosDraft(date)}
                />
              )}
              <Button
                title="DONE"
                onPress={() => {
                  if (iosDraft) onChange(fromDate(iosDraft, mode));
                  setIosDraft(null);
                }}
              />
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  );
}
