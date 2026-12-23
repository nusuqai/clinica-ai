import { ConversationDetail, ThreadMessage } from '@/apis/services/inbox/types';

export interface ComposerProps {
  conversation: ConversationDetail;
  replyTo: ThreadMessage | null;
  onClearReply: () => void;
}
