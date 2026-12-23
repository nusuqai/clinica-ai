import { QuickReply } from '@/apis/services/inbox/types';

export interface QuickReplyRowProps {
  quickReply: QuickReply;
  onPress: () => void;
  onOpenMenu: () => void;
}
