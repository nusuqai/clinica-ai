import { iconsListType } from '@/@types/mainTypes';

export interface FABProps {
  /** Translation key; shown next to the icon (extended FAB). */
  label?: string;
  icon?: iconsListType;
  onPress: () => void;
  /** Lift above the floating tab bar on tab screens. */
  isAboveTabBar?: boolean;
}
