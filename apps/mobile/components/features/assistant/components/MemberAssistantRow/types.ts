import { StaffAssistantMember } from '@/apis/@types/assistant';

export interface MemberAssistantRowProps {
  member: StaffAssistantMember;
  onToggle: (enabled: boolean) => void;
  onUnlink: () => void;
  disabled?: boolean;
}
