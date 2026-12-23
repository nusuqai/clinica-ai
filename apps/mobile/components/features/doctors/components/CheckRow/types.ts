import { ReactNode } from 'react';

export interface CheckRowProps {
  /** Plain text (branch / service names) unless `autoTranslate`. */
  label: string;
  description?: string;
  checked: boolean;
  onToggle: () => void;
  autoTranslate?: boolean;
  /** Extra content under the label when checked (e.g. price overrides). */
  children?: ReactNode;
}
