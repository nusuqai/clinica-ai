import { ReactNode } from 'react';

export interface QueryStateProps {
  isLoading: boolean;
  isError: boolean;
  /** True when the request succeeded but there is nothing to show. */
  isEmpty?: boolean;
  onRetry?: () => void;
  /** Placeholder while loading (skeleton). */
  loading: ReactNode;
  /** Shown when `isEmpty`. */
  empty?: ReactNode;
  isCompact?: boolean;
  children: ReactNode;
}
