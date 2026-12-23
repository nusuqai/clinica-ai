import { ID } from '@/apis/@types/common';
import { SenderNumber } from '@/apis/services/inbox/types';

export interface SenderNumberSheetProps {
  isVisible: boolean;
  onClose: () => void;
  numbers: SenderNumber[];
  selectedId: ID | undefined;
  onSelect: (id: ID) => void;
}
