export interface ListSkeletonProps {
  rows?: number;
  /** "card": standalone cards (lists). "row": rows inside one card. */
  variant?: 'card' | 'row';
  hasAvatar?: boolean;
}
