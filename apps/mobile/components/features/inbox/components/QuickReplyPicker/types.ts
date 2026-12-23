import { QuickReply } from '@/apis/services/inbox/types';

export interface QuickReplyPickerProps {
  isVisible: boolean;
  onClose: () => void;
  onPick: (quickReply: QuickReply) => void;
}
