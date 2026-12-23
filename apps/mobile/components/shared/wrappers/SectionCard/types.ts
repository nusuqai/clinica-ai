import { ReactNode } from 'react';
import { iconsListType } from '@/@types/mainTypes';

export interface SectionCardAction {
  /** Translation key. */
  title: string;
  icon?: iconsListType;
  onPress: () => void;
}

export interface SectionCardProps {
  /** Translation key. */
  title?: string;
  /** Translation key. */
  subtitle?: string;
  action?: SectionCardAction;
  children: ReactNode;
  /** Removes inner padding (for edge-to-edge lists). */
  isFlush?: boolean;
}
