import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { QuickReply } from '@/apis/services/inbox/types';
import { useDeleteQuickReplyMutation, useGetQuickRepliesQuery } from '@/apis/services/inbox';
import { ListScreen, LIST_CONTENT_STYLE } from '@/components/shared/layout';
import { EmptyState, ErrorState, FAB, ListSkeleton, SearchBar } from '@/components/shared/ui';
import { FlashList, showActions, showConfirm } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import useSession from '@/hooks/useSession';
import showSuccessMsg from '@/utils/showSuccessMsg';
import QuickReplyRow from '../../components/QuickReplyRow';
import styles from './styles';

/** Manage the clinic's quick replies (`quick_replies` permission). */
export default function QuickReplies() {
  const router = useRouter();
  const { can } = useSession();
  const canManage = can('quick_replies');
  const [search, setSearch] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { data, isLoading, isError, refetch } = useGetQuickRepliesQuery(
    { search: search || undefined },
    { skip: !canManage }
  );
  const [deleteQuickReply] = useDeleteQuickReplyMutation();

  const openEditor = (reply?: QuickReply) =>
    reply
      ? router.push({ pathname: '/inbox/quick-replies/[id]', params: { id: reply.id } })
      : router.push('/inbox/quick-replies/new');

  const openMenu = async (reply: QuickReply) => {
    const key = await showActions({
      title: reply.title,
      actions: [
        { key: 'edit', label: 'EDIT', icon: 'pencil' },
        { key: 'delete', label: 'DELETE', icon: 'trash2', isDestructive: true },
      ],
    });
    if (key === 'edit') openEditor(reply);
    if (key !== 'delete') return;
    const { confirmed } = await showConfirm({
      title: 'INBOX_DELETE_QUICK_REPLY',
      description: 'DELETE_CONFIRM_DESCRIPTION',
      confirmTitle: 'DELETE',
      isDestructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteQuickReply(reply.id).unwrap();
      showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const refresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  if (!canManage) {
    return (
      <ListScreen>
        <EmptyState icon="lock" title="INBOX_NO_ACCESS" description="NO_PERMISSIONS_DESCRIPTION" />
      </ListScreen>
    );
  }

  return (
    <ListScreen
      header={
        <View style={styles.search}>
          <SearchBar placeholder="INBOX_SEARCH_QUICK_REPLIES" onSearch={setSearch} />
        </View>
      }
      floating={<FAB label="INBOX_ADD_QUICK_REPLY" icon="plus" onPress={() => openEditor()} />}
    >
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlashList
          data={data}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          onRefresh={() => void refresh()}
          gap={Spacing.x3}
          contentContainerStyle={LIST_CONTENT_STYLE}
          LoadingComponent={<ListSkeleton />}
          EmptyComponent={
            search ? (
              <EmptyState icon="search" title="NO_RESULTS" />
            ) : (
              <EmptyState
                icon="zap"
                title="INBOX_NO_QUICK_REPLIES"
                description="INBOX_NO_QUICK_REPLIES_DESCRIPTION"
                action={{ title: 'INBOX_ADD_QUICK_REPLY', onPress: () => openEditor() }}
              />
            )
          }
          renderItem={({ item }) => (
            <QuickReplyRow
              quickReply={item}
              onPress={() => openEditor(item)}
              onOpenMenu={() => void openMenu(item)}
            />
          )}
        />
      )}
    </ListScreen>
  );
}
