import { useState } from 'react';
import { View } from 'react-native';
import { Channel } from '@/apis/@types/common';
import { useGetLabelsQuery } from '@/apis/services/inbox';
import { Button, ErrorState, ListSkeleton, Text } from '@/components/shared/ui';
import useResetOnOpen from '../../hooks/useResetOnOpen';
import InboxSheet from '../InboxSheet';
import { LabelDot } from '../LabelChips';
import SelectRow from '../SelectRow';
import { InboxFilters, InboxFiltersSheetProps } from './types';
import styles from './styles';

const CHANNELS: { value: Channel | undefined; label: string }[] = [
  { value: undefined, label: 'INBOX_ALL_CHANNELS' },
  { value: 'WHATSAPP', label: 'WHATSAPP' },
  { value: 'WEB', label: 'INBOX_CHANNEL_WEB' },
];

/** Channel and personal-label filters of the conversation list. */
export default function InboxFiltersSheet({
  isVisible,
  onClose,
  value,
  onApply,
}: InboxFiltersSheetProps) {
  const [draft, setDraft] = useState<InboxFilters>(value);
  const labels = useGetLabelsQuery(undefined, { skip: !isVisible });

  useResetOnOpen(isVisible, () => {
    setDraft(value);
  });

  return (
    <InboxSheet
      isVisible={isVisible}
      onClose={onClose}
      title="INBOX_FILTERS"
      footer={
        <View style={styles.actions}>
          <View style={styles.action}>
            <Button
              title="INBOX_CLEAR_FILTERS"
              variant="outlined"
              isFullWidth
              onPress={() => {
                onApply({});
                onClose();
              }}
            />
          </View>
          <View style={styles.action}>
            <Button
              title="INBOX_APPLY_FILTERS"
              isFullWidth
              onPress={() => {
                onApply(draft);
                onClose();
              }}
            />
          </View>
        </View>
      }
    >
      <View style={styles.section}>
        <Text variant="sm" color="body">
          INBOX_CHANNEL
        </Text>
        {CHANNELS.map((channel) => (
          <SelectRow
            key={channel.label}
            title={channel.label}
            autoTranslate
            isSelected={draft.channel === channel.value}
            onPress={() => setDraft((current) => ({ ...current, channel: channel.value }))}
          />
        ))}
      </View>
      <View style={styles.section}>
        <Text variant="sm" color="body">
          INBOX_LABEL
        </Text>
        <SelectRow
          title="INBOX_ALL_LABELS"
          autoTranslate
          isSelected={!draft.labelId}
          onPress={() => setDraft((current) => ({ ...current, labelId: undefined }))}
        />
        {labels.isLoading && <ListSkeleton rows={2} variant="row" hasAvatar={false} />}
        {labels.isError && <ErrorState isCompact onRetry={labels.refetch} />}
        {labels.data?.map((label) => (
          <SelectRow
            key={label.id}
            title={label.name}
            leading={<LabelDot color={label.color} size={12} />}
            isSelected={draft.labelId === label.id}
            onPress={() => setDraft((current) => ({ ...current, labelId: label.id }))}
          />
        ))}
      </View>
    </InboxSheet>
  );
}
