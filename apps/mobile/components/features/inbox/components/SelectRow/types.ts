import { ReactNode } from 'react';

export interface SelectRowProps {
  /** Plain text unless `autoTranslate`. */
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  isSelected: boolean;
  /** Checkbox look (multi-select) instead of a radio. */
  isMulti?: boolean;
  onPress: () => void;
  autoTranslate?: boolean;
  /** Extra action at the end (delete...). */
  trailing?: ReactNode;
}
