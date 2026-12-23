import { ConversationListItem } from '@/apis/@types/inbox';

export interface ConversationRowProps {
  conversation: ConversationListItem;
  onPress: () => void;
  /** Opens the row menu (long-press and the ⋮ button). */
  onOpenMenu: () => void;
}
