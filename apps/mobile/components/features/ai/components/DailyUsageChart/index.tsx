import { useRef } from 'react';
import { ScrollView, ScrollViewInstance, View } from 'react-native';
import dayjs from 'dayjs';
import { t } from 'i18next';
import { Text } from '@/components/shared/ui';
import { formatNumber } from '@/utils/format';
import { DailyUsageChartProps } from './types';
import styles, { CHART_HEIGHT } from './styles';

/**
 * Units per day as vertical bars in a horizontally swipeable strip.
 * Each column shows its value as text too, and is announced as "date: units".
 */
export default function DailyUsageChart({ days }: DailyUsageChartProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const max = Math.max(0, ...days.map((day) => day.units));

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scroll}
      // Start at the most recent days.
      onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
    >
      {days.map((day) => {
        const height = max > 0 ? Math.max((day.units / max) * CHART_HEIGHT, day.units ? 2 : 0) : 0;
        const label = dayjs(day.date).format('D/M');
        return (
          <View
            key={day.date}
            style={styles.column}
            accessible
            accessibilityLabel={`${dayjs(day.date).format('D MMMM')}: ${formatNumber(day.units)} ${t('UNIT')}`}
          >
            <Text variant="xsm" color="caption" autoTranslate={false} numberOfLines={1}>
              {day.units ? formatNumber(day.units) : '0'}
            </Text>
            <View style={styles.plot}>
              <View
                style={[styles.bar, day.units === max && max > 0 && styles.barPeak, { height }]}
              />
            </View>
            <Text variant="xsm" color="caption" autoTranslate={false} numberOfLines={1}>
              {label}
            </Text>
          </View>
        );
      })}
    </ScrollView>
  );
}
