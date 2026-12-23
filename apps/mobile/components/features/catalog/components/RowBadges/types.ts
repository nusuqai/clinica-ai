import { BadgeTone } from '@/components/shared/ui';

export interface RowBadge {
  /** Translation key, or plain text with `autoTranslate: false`. */
  label: string;
  tone: BadgeTone;
  autoTranslate?: boolean;
}

export interface RowBadgesProps {
  badges: (RowBadge | false | null | undefined)[];
}
