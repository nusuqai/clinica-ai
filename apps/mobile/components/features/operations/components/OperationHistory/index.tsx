import { View } from 'react-native';
import { EmptyState, Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { formatDateTime } from '@/utils/format';
import { OperationHistoryProps } from './types';
import styles from './styles';

/** "سجل الحالة": timeline of what happened to the case, newest first. */
export default function OperationHistory({ events }: OperationHistoryProps) {
  const sorted = [...events].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <SectionCard title="OPS_HISTORY_TITLE">
      {sorted.length ? (
        <View>
          {sorted.map((event, index) => (
            <View key={event.id} style={styles.event}>
              <View style={styles.rail}>
                <View style={[styles.dot, index === 0 && styles.dotLatest]} />
                {index < sorted.length - 1 && <View style={styles.line} />}
              </View>
              <View style={styles.body}>
                <Text variant="md" autoTranslate={false}>
                  {event.text}
                </Text>
                <Text variant="xsm" color="caption" autoTranslate={false}>
                  {[event.actorName, formatDateTime(event.createdAt)].filter(Boolean).join(' · ')}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <EmptyState isCompact icon="history" title="OPS_HISTORY_EMPTY" />
      )}
    </SectionCard>
  );
}
