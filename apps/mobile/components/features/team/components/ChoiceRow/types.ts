import { ReactNode } from 'react';

export interface ChoiceRowProps {
  /** Plain text (names, API data) unless `autoTranslate`. */
  label: string;
  description?: string;
  isSelected: boolean;
  onPress: () => void;
  /** Checkbox for multi-select, radio for single choice. */
  type?: 'checkbox' | 'radio';
  autoTranslate?: boolean;
  /** Badge or hint at the end of the row. */
  trailing?: ReactNode;
  disabled?: boolean;
}
