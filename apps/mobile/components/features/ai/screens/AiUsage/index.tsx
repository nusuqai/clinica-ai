import { View } from 'react-native';
import { t } from 'i18next';
import { AI_USAGE_KINDS, AiUsageKind } from '@/apis/services/ai/types';
import { Channel } from '@/apis/@types/common';
import { useGetAiUsageQuery } from '@/apis/services/ai';
import { AiUnitsSummary, BarRow } from '@/components/features/reports';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  BadgeTone,
  EmptyState,
  ListSkeleton,
  QueryState,
  Skeleton,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import { formatNumber } from '@/utils/format';
import DailyUsageChart from '../../components/DailyUsageChart';
import styles from './styles';

const USAGE_DAYS = 30;

const CHANNEL_META: Record<Channel, { label: string; tone: BadgeTone }> = {
  WHATSAPP: { label: 'WHATSAPP', tone: 'success' },
  WEB: { label: 'AI_CHANNEL_WEB', tone: 'info' },
};

const KIND_LABELS: Record<AiUsageKind, string> = {
  REPLY: 'AI_KIND_REPLY',
  TRANSCRIPTION: 'AI_KIND_TRANSCRIPTION',
  TTS: 'AI_KIND_TTS',
  EXTRACTION: 'AI_KIND_EXTRACTION',
  STAFF_REPLY: 'AI_KIND_STAFF_REPLY',
  MEMORY: 'AI_KIND_MEMORY',
};

/** AI units report: balance and pace, daily usage (30 days), by channel, by kind. */
export default function AiUsage() {
  const { can } = useSession();
  const canView = can('agent');
  const { data, isLoading, isError, refetch } = useGetAiUsageQuery(
    { days: USAGE_DAYS },
    { skip: !canView }
  );

  if (!canView) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="shieldCheck"
          title="NO_PERMISSIONS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  const channelTotal = data?.byChannel.reduce((sum, row) => sum + row.units, 0) ?? 0;
  const kindRows = data
    ? AI_USAGE_KINDS.map(
        (kind) => data.byKind.find((row) => row.kind === kind) ?? { kind, units: 0, count: 0 }
      )
    : [];
  const kindMax = Math.max(0, ...kindRows.map((row) => row.units));
  const periodTotal = data?.daily.reduce((sum, day) => sum + day.units, 0) ?? 0;

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={
          <View style={styles.content}>
            <Skeleton height={160} radius={20} />
            <Skeleton height={200} radius={20} />
            <ListSkeleton rows={3} variant="row" hasAvatar={false} />
          </View>
        }
      >
        {!!data && (
          <View style={styles.content}>
            <SectionCard title="AI_UNITS">
              <AiUnitsSummary stats={data.summary} />
            </SectionCard>

            <SectionCard title="AI_DAILY_USAGE" subtitle="AI_DAILY_USAGE_SUBTITLE">
              {periodTotal > 0 ? (
                <View style={styles.stack}>
                  <Text variant="sm" color="caption" autoTranslate={false}>
                    {`${t('TOTAL')}: ${formatNumber(periodTotal)} ${t('UNIT')}`}
                  </Text>
                  <DailyUsageChart days={data.daily} />
                </View>
              ) : (
                <EmptyState isCompact icon="chartColumn" title="AI_NO_USAGE" />
              )}
            </SectionCard>

            <SectionCard title="AI_USAGE_BY_CHANNEL">
              {channelTotal > 0 ? (
                <View style={styles.stack}>
                  {data.byChannel.map((row) => (
                    <BarRow
                      key={row.channel}
                      label={CHANNEL_META[row.channel].label}
                      tone={CHANNEL_META[row.channel].tone}
                      value={row.units}
                      max={channelTotal}
                      valueText={`${formatNumber(row.units)} · ${Math.round((row.units / channelTotal) * 100)}%`}
                    />
                  ))}
                </View>
              ) : (
                <EmptyState isCompact icon="messageSquare" title="AI_NO_USAGE" />
              )}
            </SectionCard>

            <SectionCard title="AI_USAGE_BY_KIND">
              {kindMax > 0 ? (
                <View style={styles.stack}>
                  {kindRows.map((row) => (
                    <BarRow
                      key={row.kind}
                      label={KIND_LABELS[row.kind]}
                      value={row.units}
                      max={kindMax}
                      valueText={`${formatNumber(row.units)} ${t('UNIT')}`}
                      caption={`${formatNumber(row.count)} ${t('AI_CALLS')}`}
                    />
                  ))}
                </View>
              ) : (
                <EmptyState isCompact icon="layers" title="AI_NO_USAGE" />
              )}
            </SectionCard>
          </View>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
