import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { ID } from '@/apis/@types/common';
import { useGetLabelsQuery, useSetConversationLabelsMutation } from '@/apis/services/inbox';
import { Button, EmptyState, ListSkeleton, QueryState, Text } from '@/components/shared/ui';
import showSuccessMsg from '@/utils/showSuccessMsg';
import useResetOnOpen from '../../hooks/useResetOnOpen';
import InboxSheet from '../InboxSheet';
import LabelForm from '../LabelForm';
import { LabelDot } from '../LabelChips';
import SelectRow from '../SelectRow';
import { LabelsSheetProps } from './types';
import styles from './styles';

/** Put personal labels on a conversation (multi-select) and create new ones inline. */
export default function LabelsSheet({
  isVisible,
  onClose,
  conversationId,
  selectedIds,
}: LabelsSheetProps) {
  const router = useRouter();
  const [selected, setSelected] = useState<ID[]>(selectedIds);
  const [isCreating, setIsCreating] = useState(false);
  const {
    data: labels,
    isLoading,
    isError,
    refetch,
  } = useGetLabelsQuery(undefined, {
    skip: !isVisible,
  });
  const [setLabels, { isLoading: isSaving }] = useSetConversationLabelsMutation();

  useResetOnOpen(isVisible, () => {
    setSelected(selectedIds);
    setIsCreating(false);
  });

  const toggle = (id: ID) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );

  const save = async () => {
    try {
      await setLabels({ conversationId, labelIds: selected }).unwrap();
      showSuccessMsg({ msg: t('INBOX_LABELS_SAVED') });
      onClose();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <InboxSheet
      isVisible={isVisible}
      onClose={onClose}
      title="INBOX_LABELS"
      footer={
        <>
          <Button title="SAVE" isFullWidth isLoading={isSaving} onPress={() => void save()} />
          <Button
            title="INBOX_MANAGE_LABELS"
            variant="ghost"
            isFullWidth
            onPress={() => {
              onClose();
              router.push('/inbox/labels');
            }}
          />
        </>
      }
    >
      <View style={styles.headerRow}>
        <Text variant="sm" color="caption">
          INBOX_LABELS_PERSONAL_HINT
        </Text>
        {!isCreating && (
          <Button
            title="INBOX_NEW_LABEL"
            size="sm"
            variant="link"
            onPress={() => setIsCreating(true)}
          />
        )}
      </View>
      {isCreating && (
        <LabelForm
          onCreated={(label) => {
            setSelected((current) => [...current, label.id]);
            setIsCreating(false);
          }}
        />
      )}
      <QueryState
        isLoading={isLoading}
        isError={isError}
        isEmpty={!labels?.length}
        onRetry={refetch}
        isCompact
        loading={<ListSkeleton rows={3} variant="row" hasAvatar={false} />}
        empty={
          isCreating ? null : (
            <EmptyState
              icon="tags"
              title="INBOX_NO_LABELS"
              description="INBOX_NO_LABELS_DESCRIPTION"
              isCompact
            />
          )
        }
      >
        <View style={styles.list}>
          {labels?.map((label) => (
            <SelectRow
              key={label.id}
              title={label.name}
              leading={<LabelDot color={label.color} size={12} />}
              isSelected={selected.includes(label.id)}
              isMulti
              onPress={() => toggle(label.id)}
            />
          ))}
        </View>
      </QueryState>
    </InboxSheet>
  );
}
