import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useGetKnowledgeDocsInfiniteQuery } from '@/apis/services/knowledge';
import { LIST_CONTENT_STYLE, ListScreen } from '@/components/shared/layout';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  ChipGroup,
  ChipOption,
  EmptyState,
  ErrorState,
  Icon,
  ListSkeleton,
  SearchBar,
  Text,
} from '@/components/shared/ui';
import { FlashList } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import useInfiniteList from '@/hooks/useInfiniteList';
import useSession from '@/hooks/useSession';
import KnowledgeDocRow from '../../components/KnowledgeDocRow';
import styles from './styles';

type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

const STATUS_OPTIONS: ChipOption<StatusFilter>[] = [
  { value: 'ALL', label: 'ALL' },
  { value: 'ACTIVE', label: 'KB_STATUS_ACTIVE' },
  { value: 'INACTIVE', label: 'KB_STATUS_INACTIVE' },
];

/** Read-only list of the knowledge base documents the AI assistant answers from. */
export default function KnowledgeList() {
  const router = useRouter();
  const { can } = useSession();
  const canView = can('agent');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const list = useInfiniteList(
    useGetKnowledgeDocsInfiniteQuery(
      {
        search: search || undefined,
        isActive: status === 'ALL' ? undefined : status === 'ACTIVE',
      },
      { skip: !canView }
    )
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

  const isFiltered = !!search || status !== 'ALL';

  return (
    <ListScreen
      header={
        <View style={styles.header}>
          <View style={styles.notice}>
            <Icon name="info" size={16} color="info" />
            <Text variant="sm" color="info" style={styles.noticeText}>
              KB_READ_ONLY_NOTE
            </Text>
          </View>
          <SearchBar placeholder="KB_SEARCH_PLACEHOLDER" onSearch={setSearch} />
          <ChipGroup options={STATUS_OPTIONS} value={status} onChange={setStatus} />
        </View>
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
          gap={Spacing.x3}
          contentContainerStyle={LIST_CONTENT_STYLE}
          LoadingComponent={<ListSkeleton />}
          EmptyComponent={
            isFiltered ? (
              <EmptyState icon="search" title="KB_NO_MATCHING_DOCS" />
            ) : (
              <EmptyState
                icon="bookOpen"
                title="KB_EMPTY_TITLE"
                description="KB_EMPTY_DESCRIPTION"
              />
            )
          }
          renderItem={({ item }) => (
            <KnowledgeDocRow
              doc={item}
              onPress={() => router.push({ pathname: '/knowledge/[id]', params: { id: item.id } })}
            />
          )}
        />
      )}
    </ListScreen>
  );
}
