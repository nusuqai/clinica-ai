import { ReactNode } from 'react';

export interface SelectableRowProps {
  /** Plain text (API data). */
  title: string;
  subtitle?: string;
  isSelected: boolean;
  /** Checkbox (multi-select) instead of a radio. */
  isMulti?: boolean;
  disabled?: boolean;
  onPress: () => void;
  trailing?: ReactNode;
  /** Shown under the text when selected (e.g. a quantity stepper). */
  children?: ReactNode;
}
