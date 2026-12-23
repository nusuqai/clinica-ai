import { ID } from '@/apis/@types/common';

export interface TeamMemberListProps {
  /** Selected ClinicMember id. */
  selectedId: ID | null;
  onSelect: (memberId: ID) => void;
  /** Skip fetching while the parent sheet is closed. */
  isEnabled: boolean;
}
