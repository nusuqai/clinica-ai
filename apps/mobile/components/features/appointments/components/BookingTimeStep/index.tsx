import { ScrollView, TouchableOpacity, View } from 'react-native';
import dayjs from 'dayjs';
import { t } from 'i18next';
import { DayAvailability } from '@/apis/services/appointments/types';
import {
  DateField,
  EmptyState,
  ErrorState,
  FormInput,
  Icon,
  ListSkeleton,
  Skeleton,
  Text,
} from '@/components/shared/ui';
import Spacing from '@/constants/Spacing';
import { formatTime, formatTimeRange } from '@/utils/format';
import { BookingTimeStepProps } from './types';
import styles from './styles';

interface InfoBoxProps {
  lines: string[];
  isWarning?: boolean;
}

function InfoBox({ lines, isWarning }: InfoBoxProps) {
  return (
    <View style={[styles.info, isWarning && styles.warning]}>
      <Icon
        name={isWarning ? 'circleAlert' : 'info'}
        size={18}
        color={isWarning ? 'warning' : 'info'}
      />
      <View style={styles.infoBody}>
        {lines.map((line) => (
          <Text
            key={line}
            variant="sm"
            color={isWarning ? 'warning' : 'info'}
            autoTranslate={false}
          >
            {line}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** Queue / day booking explanation for non-slot days. */
function queueLines(day: DayAvailability): string[] {
  const queue = day.queue;
  if (day.mode === 'ARRIVAL_BASED') {
    return [
      t('APPT_ARRIVAL_BOOKING_INFO'),
      ...(queue?.startTime
        ? [t('APPT_RECEPTION_STARTS', { time: formatTime(queue.startTime) })]
        : []),
    ];
  }
  return [
    ...(queue?.nextOrder ? [t('APPT_NEXT_ORDER_INFO', { n: queue.nextOrder })] : []),
    ...(queue
      ? [
          queue.capacity
            ? t('APPT_BOOKED_OF_CAPACITY', { booked: queue.bookedCount, capacity: queue.capacity })
            : t('APPT_BOOKED_COUNT', { booked: queue.bookedCount }),
        ]
      : []),
    ...(queue?.expectedTime
      ? [t('APPT_EXPECTED_AT', { time: formatTime(queue.expectedTime) })]
      : []),
  ];
}

/** Step 4: the day, then a slot / queue place / optional time, and notes. */
export default function BookingTimeStep({
  control,
  values,
  setValue,
  days,
  day,
}: BookingTimeStepProps) {
  const selectDate = (date: string) => {
    setValue('date', date);
    setValue('slotId', null);
    setValue('scheduledTime', null);
  };

  const renderDay = () => {
    if (!values.date) return null;
    if (day.isLoading || (day.isFetching && !day.data)) {
      return <ListSkeleton rows={2} variant="row" hasAvatar={false} />;
    }
    if (day.isError) return <ErrorState isCompact onRetry={day.refetch} />;
    const data = day.data;
    if (!data) return null;
    if (!data.isAvailable) {
      return <InfoBox isWarning lines={[data.unavailableReason ?? t('APPT_DAY_UNAVAILABLE')]} />;
    }
    if (data.mode === 'SLOT_BASED') {
      return data.slots.length ? (
        <View style={styles.group}>
          <Text variant="md" fontFamily="font600">
            APPT_CHOOSE_SLOT
          </Text>
          <View style={styles.slots}>
            {data.slots.map((slot) => {
              const isSelected = values.slotId === slot.id;
              return (
                <TouchableOpacity
                  key={slot.id}
                  style={[
                    styles.slot,
                    isSelected && styles.slotSelected,
                    !slot.isAvailable && styles.slotTaken,
                  ]}
                  disabled={!slot.isAvailable}
                  onPress={() => setValue('slotId', slot.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected, disabled: !slot.isAvailable }}
                >
                  <Text
                    variant="sm"
                    autoTranslate={false}
                    color={isSelected ? 'onAction' : slot.isAvailable ? 'heading' : 'disabled'}
                  >
                    {formatTimeRange(slot.startTime, slot.endTime)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : (
        <EmptyState isCompact icon="clock" title="APPT_NO_SLOTS" />
      );
    }
    if (data.mode === 'DAY_ONLY') {
      return (
        <View style={styles.group}>
          <InfoBox
            lines={[
              t('APPT_DAY_ONLY_INFO'),
              ...(data.dayStart
                ? [t('APPT_DAY_HOURS', { range: formatTimeRange(data.dayStart, data.dayEnd) })]
                : []),
            ]}
          />
          <DateField
            mode="time"
            label="APPT_VISIT_TIME"
            isOptional
            isClearable
            value={values.scheduledTime}
            onChange={(time) => setValue('scheduledTime', time)}
          />
        </View>
      );
    }
    return <InfoBox lines={queueLines(data)} />;
  };

  return (
    <View style={styles.container}>
      <View style={styles.group}>
        <Text variant="md" fontFamily="font600">
          APPT_CHOOSE_DAY
        </Text>
        {days.isLoading ? (
          <View style={styles.days}>
            <Skeleton height={Spacing.x14 + Spacing.x4} radius={Spacing.x4} />
          </View>
        ) : days.isError ? (
          <ErrorState isCompact onRetry={days.refetch} />
        ) : days.data?.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.days}
          >
            {days.data.map((availableDay) => {
              const date = dayjs(availableDay.date);
              const isSelected = values.date === availableDay.date;
              const color = isSelected ? 'onAction' : availableDay.isFull ? 'caption' : 'heading';
              return (
                <TouchableOpacity
                  key={availableDay.date}
                  style={[
                    styles.day,
                    isSelected && styles.daySelected,
                    availableDay.isFull && styles.dayFull,
                  ]}
                  disabled={availableDay.isFull}
                  onPress={() => selectDate(availableDay.date)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected, disabled: availableDay.isFull }}
                  accessibilityLabel={date.format('dddd D MMMM')}
                >
                  <Text
                    variant="xsm"
                    color={isSelected ? 'onAction' : 'caption'}
                    autoTranslate={false}
                  >
                    {date.format('ddd')}
                  </Text>
                  <Text variant="H3" color={color} autoTranslate={false}>
                    {date.format('D')}
                  </Text>
                  <Text
                    variant="xsm"
                    color={isSelected ? 'onAction' : 'caption'}
                    autoTranslate={availableDay.isFull}
                  >
                    {availableDay.isFull ? 'APPT_DAY_FULL' : date.format('MMM')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : (
          <EmptyState isCompact icon="calendarX" title="APPT_NO_AVAILABLE_DAYS" />
        )}
      </View>

      {renderDay()}

      <FormInput
        control={control}
        name="patientNotes"
        label="NOTES"
        placeholder="APPT_NOTES_PLACEHOLDER"
        isOptional
        multiline
        inputStyle={styles.multiline}
      />
    </View>
  );
}
