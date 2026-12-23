import { ReactNode } from 'react';
import { iconsListType } from '@/@types/mainTypes';

export type NoticeTone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

export interface StatusNoticeProps {
  tone?: NoticeTone;
  icon?: iconsListType;
  /** Translation key unless `autoTranslate` is false. */
  text: string;
  autoTranslate?: boolean;
  /** Extra content under the text (e.g. a button). */
  children?: ReactNode;
}
