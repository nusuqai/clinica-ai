import { View } from 'react-native';
import { BranchHour } from '@/apis/services/branches/types';
import { DAYS_OF_WEEK, DayOfWeek } from '@/apis/@types/common';
import { ChipGroup, DateField, Text } from '@/components/shared/ui';
import { HoursEditorProps } from './types';
import styles from './styles';

type DayMode = 'UNSET' | 'OPEN' | 'CLOSED';

const MODE_OPTIONS: { value: DayMode; label: string }[] = [
  { value: 'UNSET', label: 'BRANCH_DAY_UNSET' },
  { value: 'OPEN', label: 'BRANCH_DAY_OPEN' },
  { value: 'CLOSED', label: 'BRANCH_DAY_CLOSED' },
];

const modeOf = (hour?: BranchHour): DayMode => {
  if (!hour) return 'UNSET';
  return hour.isClosed ? 'CLOSED' : 'OPEN';
};

/** Weekly opening hours, Saturday first: not set / open (from–to) / closed. */
export default function HoursEditor({ value, onChange, error }: HoursEditorProps) {
  const byDay = new Map(value.map((hour) => [hour.dayOfWeek, hour]));

  const setDay = (day: DayOfWeek, hour: BranchHour | null) => {
    const others = value.filter((item) => item.dayOfWeek !== day);
    onChange(hour ? [...others, hour] : others);
  };

  const setMode = (day: DayOfWeek, mode: DayMode) => {
    const current = byDay.get(day);
    if (mode === 'UNSET') return setDay(day, null);
    if (mode === 'CLOSED') {
      return setDay(day, { dayOfWeek: day, isClosed: true, openTime: null, closeTime: null });
    }
    return setDay(day, {
      dayOfWeek: day,
      isClosed: false,
      openTime: current?.openTime ?? null,
      closeTime: current?.closeTime ?? null,
    });
  };

  return (
    <View style={styles.container}>
      {DAYS_OF_WEEK.map((day) => {
        const hour = byDay.get(day);
        const mode = modeOf(hour);
        return (
          <View key={day} style={styles.day}>
            <Text variant="md" fontFamily="font600">
              {`DAY_${day}`}
            </Text>
            <ChipGroup
              options={MODE_OPTIONS}
              value={mode}
              isScrollable={false}
              onChange={(next) => setMode(day, next)}
            />
            {mode === 'OPEN' && !!hour && (
              <View style={styles.times}>
                <View style={styles.time}>
                  <DateField
                    mode="time"
                    label="FROM"
                    value={hour.openTime}
                    onChange={(time) => setDay(day, { ...hour, openTime: time })}
                  />
                </View>
                <View style={styles.time}>
                  <DateField
                    mode="time"
                    label="TO"
                    value={hour.closeTime}
                    onChange={(time) => setDay(day, { ...hour, closeTime: time })}
                  />
                </View>
              </View>
            )}
          </View>
        );
      })}
      {!!error && (
        <Text variant="xsm" color="danger">
          {error}
        </Text>
      )}
    </View>
  );
}

/** Open days need both times. */
export const areHoursValid = (hours: BranchHour[]) =>
  hours.every((hour) => hour.isClosed || (!!hour.openTime && !!hour.closeTime));
