import { ID } from '@/apis/@types/common';
import { SenderNumber } from '@/apis/@types/inbox';

export interface SenderNumberSheetProps {
  isVisible: boolean;
  onClose: () => void;
  numbers: SenderNumber[];
  selectedId: ID | undefined;
  onSelect: (id: ID) => void;
}
