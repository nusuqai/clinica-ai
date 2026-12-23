import { ThreadMessage } from '@/apis/services/inbox/types';

export interface MessageBubbleProps {
  message: ThreadMessage;
  /** Opens the message actions (reply, note, copy, escalate). */
  onLongPress: (message: ThreadMessage) => void;
  onOpenImage: (uri: string) => void;
}
