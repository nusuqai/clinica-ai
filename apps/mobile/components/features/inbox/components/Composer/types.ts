import { ConversationDetail, ThreadMessage } from '@/apis/@types/inbox';

export interface ComposerProps {
  conversation: ConversationDetail;
  replyTo: ThreadMessage | null;
  onClearReply: () => void;
}
