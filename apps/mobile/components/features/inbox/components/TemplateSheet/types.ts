import { ID } from '@/apis/@types/common';

export interface TemplateSheetProps {
  isVisible: boolean;
  onClose: () => void;
  conversationId: ID;
  senderNumberId?: ID;
}
