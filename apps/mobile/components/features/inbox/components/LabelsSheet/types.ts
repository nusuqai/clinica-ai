import { ID } from '@/apis/@types/common';

export interface LabelsSheetProps {
  isVisible: boolean;
  onClose: () => void;
  conversationId: ID;
  /** Labels currently on the conversation. */
  selectedIds: ID[];
}
