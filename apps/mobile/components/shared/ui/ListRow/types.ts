import { ReactNode } from 'react';

export interface ListRowProps {
  /** Avatar, icon chip... rendered at the start. */
  leading?: ReactNode;
  /** Plain text (names, API data) unless `autoTranslate`. */
  title: string;
  subtitle?: string;
  /** Small caption under the subtitle (dates, counts). */
  meta?: string;
  /** Badges or a value rendered at the end. */
  trailing?: ReactNode;
  /** Extra content under the text block (badges row, progress...). */
  footer?: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  showChevron?: boolean;
  /** Translate title/subtitle/meta as keys. Defaults to false (API data). */
  autoTranslate?: boolean;
  /** Render as a standalone card (lists) instead of a plain row (inside cards). */
  isCard?: boolean;
}
