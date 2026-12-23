import { iconsListType } from '@/@types/mainTypes';
import { BadgeTone } from '@/components/shared/ui/Badge/types';

export interface StatCardProps {
  /** Translation key. */
  label: string;
  /** Already formatted value; `undefined` renders a skeleton. */
  value?: string | number;
  icon: iconsListType;
  tone?: BadgeTone;
  onPress?: () => void;
}
