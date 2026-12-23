import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { InboxQuickFilter } from '@/apis/services/inbox/types';
import { useGetConversationsInfiniteQuery, useGetInboxCountsQuery } from '@/apis/services/inbox';
import { ListScreen, TabScreenHeader, TAB_LIST_CONTENT_STYLE } from '@/components/shared/layout';
import {
  ChipGroup,
  ChipOption,
  EmptyState,
  ErrorState,
  IconButton,
  ListSkeleton,
  SearchBar,
} from '@/components/shared/ui';
import { FlashList } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import useInfiniteList from '@/hooks/useInfiniteList';
import useSession from '@/hooks/useSession';
import ConversationRow from '../../components/ConversationRow';
import ConversationSheets from '../../components/ConversationSheets';
import InboxFiltersSheet from '../../components/InboxFiltersSheet';
import { InboxFilters } from '../../components/InboxFiltersSheet/types';
import { QUICK_FILTERS } from '../../constants';
import useConversationActions from '../../hooks/useConversationActions';
import styles from './styles';

/** Inbox tab: WhatsApp and website conversations with quick filters. */
export default function InboxList() {
  const router = useRouter();
  const { can } = useSession();
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState<InboxQuickFilter>('ALL');
  const [filters, setFilters] = useState<InboxFilters>({});
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const actions = useConversationActions();
  const canUseInbox = can('messages');

  const { data: counts } = useGetInboxCountsQuery(undefined, { skip: !canUseInbox });
  const list = useInfiniteList(
    useGetConversationsInfiniteQuery(
      {
        search: search || undefined,
        filter: quickFilter === 'ALL' ? undefined : quickFilter,
        channel: filters.channel,
        labelId: filters.labelId,
      },
      { skip: !canUseInbox }
    )
  );

  const chipOptions: ChipOption<InboxQuickFilter>[] = QUICK_FILTERS.map((option) => ({
    ...option,
    count: option.value === 'NEEDS_REPLY' ? counts?.needsReply : undefined,
  }));

  const hasExtraFilters = !!filters.channel || !!filters.labelId;
  const isFiltered = !!search || quickFilter !== 'ALL' || hasExtraFilters;

  if (!canUseInbox) {
    return (
      <ListScreen header={<TabScreenHeader title="INBOX_TITLE" />}>
        <EmptyState icon="lock" title="INBOX_NO_ACCESS" description="NO_PERMISSIONS_DESCRIPTION" />
      </ListScreen>
    );
  }

  return (
    <ListScreen
      header={
        <TabScreenHeader
          title="INBOX_TITLE"
          actions={
            <>
              {can('quick_replies') && (
                <IconButton
                  icon="zap"
                  accessibilityLabel="INBOX_QUICK_REPLIES"
                  onPress={() => router.push('/inbox/quick-replies')}
                />
              )}
              <View style={styles.filterButton}>
                <IconButton
                  icon="funnel"
                  accessibilityLabel="INBOX_FILTERS"
                  onPress={() => setIsFiltersOpen(true)}
                />
                {hasExtraFilters && <View style={styles.filterDot} />}
              </View>
            </>
          }
        >
          <View style={styles.search}>
            <SearchBar placeholder="INBOX_SEARCH_PLACEHOLDER" onSearch={setSearch} />
          </View>
          <ChipGroup options={chipOptions} value={quickFilter} onChange={setQuickFilter} />
        </TabScreenHeader>
      }
    >
      {list.isError ? (
        <ErrorState onRetry={list.refresh} />
      ) : (
        <FlashList
          data={list.items}
          isLoading={list.isLoading}
          isLoadingMore={list.isLoadingMore}
          isRefreshing={list.isRefreshing}
          onRefresh={list.refresh}
          onEndReached={list.loadMore}
          gap={Spacing.x2}
          contentContainerStyle={TAB_LIST_CONTENT_STYLE}
          LoadingComponent={<ListSkeleton rows={7} />}
          EmptyComponent={
            isFiltered ? (
              <EmptyState icon="search" title="INBOX_NO_MATCHING_CONVERSATIONS" />
            ) : (
              <EmptyState
                icon="messageSquare"
                title="INBOX_NO_CONVERSATIONS"
                description="INBOX_NO_CONVERSATIONS_DESCRIPTION"
              />
            )
          }
          renderItem={({ item }) => (
            <ConversationRow
              conversation={item}
              onPress={() => router.push({ pathname: '/inbox/[id]', params: { id: item.id } })}
              onOpenMenu={() => void actions.openMenu(item)}
            />
          )}
        />
      )}
      <InboxFiltersSheet
        isVisible={isFiltersOpen}
        onClose={() => setIsFiltersOpen(false)}
        value={filters}
        onApply={setFilters}
      />
      <ConversationSheets
        sheet={actions.sheet}
        isOpen={actions.isSheetOpen}
        onClose={actions.closeSheet}
      />
    </ListScreen>
  );
}
