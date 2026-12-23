import { View } from 'react-native';
import { t } from 'i18next';
import { Badge, Text } from '@/components/shared/ui';
import { formatNumber } from '@/utils/format';
import MetricTile, { metricGridStyle } from '../MetricTile';
import { AiUnitsSummaryProps } from './types';
import styles from './styles';

/** AI units: remaining (large, amber/red when low/out), then consumption metrics. */
export default function AiUnitsSummary({ stats }: AiUnitsSummaryProps) {
  const isOut = stats.remaining <= 0;
  const isLow = !isOut && stats.remaining <= stats.lowUnitsThreshold;
  const unit = t('UNIT');

  return (
    <View style={styles.container}>
      <View style={styles.hero}>
        <Text variant="sm" color="caption">
          REPORTS_AI_REMAINING
        </Text>
        <View style={styles.heroRow}>
          <Text
            variant="H1"
            autoTranslate={false}
            color={isOut ? 'danger' : isLow ? 'warning' : 'heading'}
          >
            {`${formatNumber(stats.remaining)} ${unit}`}
          </Text>
          {isOut && <Badge label="AI_UNITS_OUT" tone="danger" icon="circleAlert" />}
          {isLow && <Badge label="AI_UNITS_LOW" tone="warning" icon="circleAlert" />}
        </View>
      </View>
      <View style={metricGridStyle}>
        <MetricTile label="REPORTS_AI_CONSUMED" value={formatNumber(stats.consumed)} />
        <MetricTile label="REPORTS_AI_DAILY_AVERAGE" value={formatNumber(stats.dailyAverage)} />
        <MetricTile
          label="REPORTS_AI_PER_CONVERSATION"
          value={formatNumber(stats.perConversation)}
        />
        <MetricTile
          label="REPORTS_AI_DAYS_LEFT"
          value={
            stats.projectedDaysLeft === null
              ? '—'
              : `${formatNumber(Math.floor(stats.projectedDaysLeft))} ${t('DAYS')}`
          }
          valueColor={
            stats.projectedDaysLeft !== null && stats.projectedDaysLeft < 7 ? 'warning' : 'heading'
          }
        />
      </View>
    </View>
  );
}
