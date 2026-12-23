import { ConversationDetail } from '@/apis/services/inbox/types';

export interface ThreadHeaderProps {
  /** Undefined while loading. */
  conversation?: ConversationDetail;
  onBack: () => void;
  onOpenMenu: () => void;
  /** Set when the contact is a linked patient and the member can open patient files. */
  onOpenPatient?: () => void;
  onToggleAi: () => void;
  isTogglingAi: boolean;
}
