import { QuickReply } from '@/apis/@types/inbox';

export interface QuickReplyRowProps {
  quickReply: QuickReply;
  onPress: () => void;
  onOpenMenu: () => void;
}
