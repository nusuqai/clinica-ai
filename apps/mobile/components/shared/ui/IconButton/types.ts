import { iconsListType } from '@/@types/mainTypes';

export interface IconButtonProps {
  icon: iconsListType;
  onPress: () => void;
  /** Spoken label for screen readers (translation key). */
  accessibilityLabel?: string;
  tone?: 'default' | 'danger' | 'primary';
  /** Mirror the icon in RTL (arrows, chevrons). */
  isDirectional?: boolean;
  disabled?: boolean;
}
