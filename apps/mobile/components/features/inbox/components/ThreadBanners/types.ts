import { ConversationReminder, Escalation } from '@/apis/services/inbox/types';

export interface ThreadBannersProps {
  escalations: Escalation[];
  reminders: ConversationReminder[];
  onResolveEscalation: (escalationId: string) => void;
  onCompleteReminder: (reminderId: string) => void;
  /** Id currently being resolved / completed. */
  busyId: string | null;
}
