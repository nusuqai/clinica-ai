import { StaffAssistantMember } from '@/apis/services/assistant/types';

export interface MemberAssistantRowProps {
  member: StaffAssistantMember;
  onToggle: (enabled: boolean) => void;
  onUnlink: () => void;
  disabled?: boolean;
}
