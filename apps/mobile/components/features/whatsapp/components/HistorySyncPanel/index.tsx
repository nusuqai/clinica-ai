import { useState } from 'react';
import { View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { t } from 'i18next';
import {
  useGetHistorySyncQuery,
  useResumeHistorySyncMutation,
  useStartHistorySyncMutation,
  useStopHistorySyncMutation,
} from '@/apis/services/whatsapp';
import { Badge, Button, Icon, ProgressLine, Text } from '@/components/shared/ui';
import { formatDateTime, formatNumber } from '@/utils/format';
import { HISTORY_SYNC_STATUS_META, POLL_INTERVAL_MS } from '../../meta';
import { HistorySyncPanelProps } from './types';
import styles, { PROGRESS_FILL_COLOR, PROGRESS_TRACK_COLOR } from './styles';

/** Import of the last 90 days of chats: start / stop / resume with live progress. */
export default function HistorySyncPanel({ numberId, initial }: HistorySyncPanelProps) {
  const isFocused = useIsFocused();
  const [shouldPoll, setShouldPoll] = useState(initial?.status === 'RUNNING');
  // Polls only while the import is running and the screen is focused.
  const query = useGetHistorySyncQuery(numberId, {
    skip: !isFocused,
    pollingInterval: isFocused && shouldPoll ? POLL_INTERVAL_MS : 0,
  });
  const sync = query.data !== undefined ? query.data : initial;
  const isRunning = sync?.status === 'RUNNING';

  if (isRunning !== shouldPoll) setShouldPoll(isRunning);

  const [start, startState] = useStartHistorySyncMutation();
  const [stop, stopState] = useStopHistorySyncMutation();
  const [resume, resumeState] = useResumeHistorySyncMutation();
  const isBusy = startState.isLoading || stopState.isLoading || resumeState.isLoading;

  const run = async (action: typeof start) => {
    try {
      await action(numberId).unwrap();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const meta = sync ? HISTORY_SYNC_STATUS_META[sync.status] : null;

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Icon name="history" size={18} color="action" />
        <View style={styles.headerText}>
          <Text variant="sm" fontFamily="font700">
            WA_HISTORY_SYNC
          </Text>
          <Text variant="xsm" color="caption">
            WA_HISTORY_SYNC_HINT
          </Text>
        </View>
        {!!meta && <Badge label={meta.label} tone={meta.tone} />}
      </View>

      {!!sync && (
        <View
          accessible
          accessibilityLabel={`${t('WA_SYNC_CHATS')}: ${sync.nextIndex} / ${sync.totalChats}`}
        >
          <ProgressLine
            total={Math.max(sync.totalChats, 1)}
            progress={sync.status === 'COMPLETED' ? Math.max(sync.totalChats, 1) : sync.nextIndex}
            progressColor={PROGRESS_TRACK_COLOR}
            fillColor={PROGRESS_FILL_COLOR}
            customHeight={6}
          />
        </View>
      )}

      {!!sync && (
        <View style={styles.stats}>
          <Text variant="xsm" color="body" autoTranslate={false}>
            {`${t('WA_SYNC_CHATS')}: ${formatNumber(sync.nextIndex)} / ${formatNumber(sync.totalChats)}`}
          </Text>
          <Text variant="xsm" color="body" autoTranslate={false}>
            {`${t('WA_SYNC_MESSAGES')}: ${formatNumber(sync.messagesImported)}`}
          </Text>
        </View>
      )}

      {sync?.status === 'FAILED' && !!sync.error && (
        <Text variant="xsm" color="danger" autoTranslate={false}>
          {sync.error}
        </Text>
      )}
      {sync?.status === 'COMPLETED' && !!sync.finishedAt && (
        <Text variant="xsm" color="caption" autoTranslate={false}>
          {`${t('WA_SYNC_FINISHED_AT')}: ${formatDateTime(sync.finishedAt)}`}
        </Text>
      )}

      {!sync || sync.status === 'COMPLETED' ? (
        <Button
          title={sync ? 'WA_SYNC_RESTART' : 'WA_SYNC_START'}
          size="sm"
          variant="outlined"
          prefix={<Icon name="download" size={16} color="action" />}
          onPress={() => run(start)}
          isLoading={startState.isLoading}
          disabled={isBusy}
        />
      ) : isRunning ? (
        <Button
          title="WA_SYNC_STOP"
          size="sm"
          variant="outlined"
          prefix={<Icon name="pause" size={16} color="action" />}
          onPress={() => run(stop)}
          isLoading={stopState.isLoading}
          disabled={isBusy}
        />
      ) : (
        <Button
          title="WA_SYNC_RESUME"
          size="sm"
          variant="outlined"
          prefix={<Icon name="play" size={16} color="action" />}
          onPress={() => run(resume)}
          isLoading={resumeState.isLoading}
          disabled={isBusy}
        />
      )}
    </View>
  );
}
