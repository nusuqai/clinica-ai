import ErrorState from '@/components/shared/ui/ErrorState';
import { QueryStateProps } from './types';

/**
 * Renders the right state for an RTK Query result: loading -> error -> empty -> content.
 * @example
 * <QueryState isLoading={isLoading} isError={isError} onRetry={refetch}
 *   loading={<ListSkeleton />} isEmpty={!data?.length} empty={<EmptyState title="NO_X" />}>
 *   ...content
 * </QueryState>
 */
export default function QueryState({
  isLoading,
  isError,
  isEmpty = false,
  onRetry,
  loading,
  empty = null,
  isCompact,
  children,
}: QueryStateProps) {
  if (isLoading) return <>{loading}</>;
  if (isError) return <ErrorState onRetry={onRetry} isCompact={isCompact} />;
  if (isEmpty) return <>{empty}</>;
  return <>{children}</>;
}
