import { QuickReply } from '@/apis/@types/inbox';

export interface QuickReplyPickerProps {
  isVisible: boolean;
  onClose: () => void;
  onPick: (quickReply: QuickReply) => void;
}
