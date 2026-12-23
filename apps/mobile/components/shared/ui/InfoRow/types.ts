import { ReactNode } from 'react';
import { iconsListType } from '@/@types/mainTypes';

export interface InfoRowProps {
  /** Translation key. */
  label: string;
  /** Plain text value (API data). Empty values render a dash. */
  value?: string | number | null;
  icon?: iconsListType;
  /** Custom value content instead of `value`. */
  children?: ReactNode;
  /** Stack label above the value for long text (notes, addresses). */
  isStacked?: boolean;
}
