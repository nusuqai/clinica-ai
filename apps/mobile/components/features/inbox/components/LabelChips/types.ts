import { InboxLabel } from '@/apis/services/inbox/types';

export interface LabelChipsProps {
  labels: InboxLabel[];
  /** Show at most this many chips, then "+N". */
  max?: number;
  size?: 'sm' | 'md';
}

export interface LabelDotProps {
  color: string;
  size?: number;
}
