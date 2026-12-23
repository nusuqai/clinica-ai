import { iconsListType } from '@/@types/mainTypes';

export interface EmptyStateProps {
  icon?: iconsListType;
  /** Translation key. */
  title: string;
  /** Translation key. */
  description?: string;
  action?: { title: string; onPress: () => void };
  /** Smaller version for use inside a card. */
  isCompact?: boolean;
}
