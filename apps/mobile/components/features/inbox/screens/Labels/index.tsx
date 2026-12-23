import { View } from 'react-native';
import { t } from 'i18next';
import { InboxLabel } from '@/apis/services/inbox/types';
import { useDeleteLabelMutation, useGetLabelsQuery } from '@/apis/services/inbox';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { EmptyState, IconButton, ListRow, ListSkeleton, QueryState } from '@/components/shared/ui';
import { SectionCard, showConfirm } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';
import LabelForm from '../../components/LabelForm';
import { LabelDot } from '../../components/LabelChips';
import styles from './styles';

/** Manage personal inbox labels: create and delete. */
export default function Labels() {
  const { data, isLoading, isError, refetch } = useGetLabelsQuery();
  const [deleteLabel] = useDeleteLabelMutation();

  const remove = async (label: InboxLabel) => {
    const { confirmed } = await showConfirm({
      title: 'INBOX_DELETE_LABEL',
      description: 'INBOX_DELETE_LABEL_DESCRIPTION',
      confirmTitle: 'DELETE',
      isDestructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteLabel(label.id).unwrap();
      showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <ScreenWrapper variant="main" isScrollable>
      <SectionCard title="INBOX_NEW_LABEL" subtitle="INBOX_LABELS_PERSONAL_HINT">
        <LabelForm />
      </SectionCard>
      <SectionCard title="INBOX_MY_LABELS">
        <QueryState
          isLoading={isLoading}
          isError={isError}
          isEmpty={!data?.length}
          onRetry={refetch}
          isCompact
          loading={<ListSkeleton rows={3} variant="row" hasAvatar={false} />}
          empty={
            <EmptyState
              icon="tags"
              title="INBOX_NO_LABELS"
              description="INBOX_NO_LABELS_DESCRIPTION"
              isCompact
            />
          }
        >
          <View style={styles.list}>
            {data?.map((label) => (
              <ListRow
                key={label.id}
                leading={<LabelDot color={label.color} size={14} />}
                title={label.name}
                trailing={
                  <IconButton
                    icon="trash2"
                    tone="danger"
                    onPress={() => void remove(label)}
                    accessibilityLabel="DELETE"
                  />
                }
              />
            ))}
          </View>
        </QueryState>
      </SectionCard>
    </ScreenWrapper>
  );
}
