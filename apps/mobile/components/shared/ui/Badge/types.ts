import { iconsListType } from '@/@types/mainTypes';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps {
  /** Translation key, or plain text with `autoTranslate={false}`. */
  label: string;
  tone?: BadgeTone;
  icon?: iconsListType;
  autoTranslate?: boolean;
  size?: 'sm' | 'md';
}
