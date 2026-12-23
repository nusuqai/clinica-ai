import { ID } from '@/apis/@types/common';

export interface MessageNoteSheetProps {
  isVisible: boolean;
  onClose: () => void;
  conversationId: ID;
  messageId: ID | null;
}
