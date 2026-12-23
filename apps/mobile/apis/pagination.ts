import { PaginatedResponse } from '@/apis/@types/general';

/**
 * Infinite-query options for page-numbered list endpoints (`?page=N`, response
 * `PaginatedResponse<T>`). Spread into `build.infiniteQuery`:
 *
 * @example
 * getPatients: build.infiniteQuery<PaginatedResponse<PatientListItem>, GetPatientsParams, number>({
 *   infiniteQueryOptions: PAGE_INFINITE_OPTIONS,
 *   query: ({ queryArg, pageParam }) => ({ url: '/patients', params: { ...queryArg, page: pageParam } }),
 *   providesTags: ['Patient'],
 * }),
 *
 * Consume it with `useInfiniteList(useGetPatientsInfiniteQuery(params))`.
 */
export const PAGE_INFINITE_OPTIONS = {
  initialPageParam: 1,
  getNextPageParam: <T>(
    lastPage: PaginatedResponse<T>,
    _allPages: unknown,
    lastPageParam: number
  ) => (lastPage.next ? lastPageParam + 1 : undefined),
};

export const DEFAULT_PAGE_SIZE = 20;
