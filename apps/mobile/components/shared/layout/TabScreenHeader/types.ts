import { ReactNode } from 'react';

export interface TabScreenHeaderProps {
  /** Translation key (or plain text with `autoTranslate={false}`). */
  title: string;
  subtitle?: string;
  autoTranslate?: boolean;
  /** Icon buttons at the end of the title row. */
  actions?: ReactNode;
  /** Content under the title (search, filters). */
  children?: ReactNode;
}
