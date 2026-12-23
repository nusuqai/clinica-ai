import { ScrollView, TouchableOpacity, View } from 'react-native';
import dayjs from 'dayjs';
import { t } from 'i18next';
import { Skeleton, Text } from '@/components/shared/ui';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { DayStripProps } from './types';
import styles from './styles';

const SKELETON_DAYS = Array.from({ length: 6 }, (_, index) => index);

/**
 * Swipeable strip of the next 30 days. Each day shows available / booked /
 * blocked counts; days the doctor doesn't work are dimmed. In RTL the
 * ScrollView starts from the right (start) edge.
 */
export default function DayStrip({ days, selectedDate, onSelect, isLoading }: DayStripProps) {
  if (isLoading) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {SKELETON_DAYS.map((index) => (
          <Skeleton
            key={index}
            width={Spacing.x14 + Spacing.x2}
            height={Spacing.x14 + Spacing.x4}
            radius={Radius.md}
          />
        ))}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {days.map(({ date, summary }) => {
        const isSelected = date === selectedDate;
        const isOff = !summary?.mode;
        const parsed = dayjs(date);
        const textColor = isSelected ? 'onAction' : isOff ? 'disabled' : 'heading';
        const label = `${parsed.format('dddd D MMMM')}${
          summary
            ? `، ${t('SCHEDULE_AVAILABLE')} ${summary.available}، ${t('SCHEDULE_BOOKED')} ${summary.booked}، ${t('SCHEDULE_BLOCKED')} ${summary.blocked}`
            : ''
        }`;

        return (
          <TouchableOpacity
            key={date}
            style={[styles.day, isOff && styles.dayOff, isSelected && styles.daySelected]}
            onPress={() => onSelect(date)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={label}
          >
            <Text variant="xsm" color={isSelected ? 'onAction' : 'caption'} autoTranslate={false}>
              {parsed.format('ddd')}
            </Text>
            <Text variant="H4" color={textColor} autoTranslate={false}>
              {parsed.format('D')}
            </Text>
            <View style={styles.counts}>
              {!!summary?.available && <View style={[styles.dot, styles.dotAvailable]} />}
              {!!summary?.booked && <View style={[styles.dot, styles.dotBooked]} />}
              {!!summary?.blocked && <View style={[styles.dot, styles.dotBlocked]} />}
              {!!summary && !isOff && (
                <Text
                  variant="xsm"
                  color={isSelected ? 'onAction' : 'caption'}
                  autoTranslate={false}
                >
                  {`${summary.booked}/${summary.available + summary.booked}`}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
