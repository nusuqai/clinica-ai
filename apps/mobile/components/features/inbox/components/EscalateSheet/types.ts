import { ID } from '@/apis/@types/common';

export interface EscalateSheetProps {
  isVisible: boolean;
  onClose: () => void;
  conversationId: ID;
  /** Escalating a specific message from the thread. */
  messageId?: ID;
}
