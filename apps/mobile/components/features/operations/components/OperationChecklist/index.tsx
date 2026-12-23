import { View } from 'react-native';
import { t } from 'i18next';
import {
  useAddOperationChecklistItemsMutation,
  useDeleteOperationChecklistItemMutation,
  useToggleOperationChecklistItemMutation,
} from '@/apis/services/operations';
import { Checkbox, EmptyState, IconButton, ProgressLine, Text } from '@/components/shared/ui';
import { SectionCard, showConfirm, showInput } from '@/components/shared/wrappers';
import { formatShortStamp } from '@/utils/format';
import { PROGRESS_COLORS } from '../OperationRow/styles';
import { OperationChecklistProps } from './types';
import styles from './styles';

/** Preparation checklist: add several items at once (one per line), tick, delete. */
export default function OperationChecklist({ operation, canEdit }: OperationChecklistProps) {
  const [addItems] = useAddOperationChecklistItemsMutation();
  const [toggleItem] = useToggleOperationChecklistItemMutation();
  const [deleteItem] = useDeleteOperationChecklistItemMutation();
  const items = [...operation.checklist].sort((a, b) => a.sortOrder - b.sortOrder);
  const doneCount = items.filter((item) => !!item.doneAt).length;

  const onAdd = async () => {
    const text = await showInput({
      title: 'OPS_CHECKLIST_ADD',
      label: 'OPS_CHECKLIST_ADD_HINT',
      placeholder: t('OPS_CHECKLIST_ADD_PLACEHOLDER'),
      isMultiline: true,
      isRequired: true,
      confirmTitle: 'ADD',
    });
    const labels = (text ?? '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (!labels.length) return;
    try {
      await addItems({ id: operation.id, labels }).unwrap();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const onDelete = async (itemId: string, label: string) => {
    const { confirmed } = await showConfirm({
      title: 'OPS_CHECKLIST_DELETE_TITLE',
      description: label,
      autoTranslate: false,
      confirmTitle: 'DELETE',
      isDestructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteItem({ id: operation.id, itemId }).unwrap();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <SectionCard
      title="OPS_CHECKLIST_TITLE"
      action={canEdit ? { title: 'ADD', icon: 'plus', onPress: () => void onAdd() } : undefined}
    >
      {items.length ? (
        <View style={styles.list}>
          <View style={styles.progress}>
            <View style={styles.flex}>
              <ProgressLine
                total={items.length}
                progress={doneCount}
                progressColor={PROGRESS_COLORS.track}
                fillColor={PROGRESS_COLORS.fill}
                customHeight={6}
              />
            </View>
            <Text variant="xsm" color="caption" autoTranslate={false}>
              {`${doneCount}/${items.length}`}
            </Text>
          </View>
          {items.map((item) => {
            const isDone = !!item.doneAt;
            return (
              <View key={item.id} style={styles.item}>
                <Checkbox
                  checked={isDone}
                  size={22}
                  onPress={
                    canEdit
                      ? () =>
                          void toggleItem({ id: operation.id, itemId: item.id, isDone: !isDone })
                            .unwrap()
                            .catch(() => undefined)
                      : undefined
                  }
                />
                <View style={styles.flex}>
                  <Text
                    variant="md"
                    color={isDone ? 'caption' : 'heading'}
                    autoTranslate={false}
                    style={isDone && styles.doneText}
                  >
                    {item.label}
                  </Text>
                  {isDone && (
                    <Text variant="xsm" color="caption" autoTranslate={false}>
                      {[item.doneByName, formatShortStamp(item.doneAt)].filter(Boolean).join(' · ')}
                    </Text>
                  )}
                </View>
                {canEdit && (
                  <IconButton
                    icon="trash2"
                    tone="danger"
                    accessibilityLabel="DELETE"
                    onPress={() => void onDelete(item.id, item.label)}
                  />
                )}
              </View>
            );
          })}
        </View>
      ) : (
        <EmptyState isCompact icon="clipboardList" title="OPS_CHECKLIST_EMPTY" />
      )}
    </SectionCard>
  );
}
