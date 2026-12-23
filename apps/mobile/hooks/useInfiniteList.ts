import { useMemo, useState } from 'react';
import { PaginatedResponse } from '@/apis/@types/general';

/** The subset of an RTK Query infinite-query hook result this hook needs. */
interface InfiniteQueryResult<T> {
  data?: { pages: PaginatedResponse<T>[] };
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => unknown;
  refetch: () => unknown;
}

interface UseInfiniteListReturn<T> {
  items: T[];
  /** Total count reported by the backend (first page). */
  total: number | undefined;
  isLoading: boolean;
  isError: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  loadMore: () => void;
  refresh: () => void;
}

/**
 * Flattens an RTK Query infinite query into list props for `FlashList`
 * (items, load-more with guards, pull-to-refresh state).
 * @example
 * const list = useInfiniteList(useGetPatientsInfiniteQuery({ search }));
 * <FlashList data={list.items} onEndReached={list.loadMore} onRefresh={list.refresh} ... />
 */
export default function useInfiniteList<T>(
  query: InfiniteQueryResult<T>
): UseInfiniteListReturn<T> {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const items = useMemo(
    () => query.data?.pages.flatMap((page) => page.results) ?? [],
    [query.data]
  );

  const loadMore = () => {
    if (query.isFetching || !query.hasNextPage) return;
    query.fetchNextPage();
  };

  const refresh = async () => {
    setIsRefreshing(true);
    try {
      await query.refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  return {
    items,
    total: query.data?.pages[0]?.count,
    isLoading: query.isLoading,
    isError: query.isError && !items.length,
    isRefreshing,
    isLoadingMore: query.isFetchingNextPage,
    hasMore: query.hasNextPage,
    loadMore,
    refresh: () => void refresh(),
  };
}
