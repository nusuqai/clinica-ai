import { ID } from '@/apis/@types/common';

export interface AssignSheetProps {
  isVisible: boolean;
  onClose: () => void;
  conversationId: ID;
  /** Current assignee's ClinicMember id. */
  currentMemberId: ID | null;
}
