import { ClinicMember } from '@/apis/@types/team';

export interface MemberRowProps {
  member: ClinicMember;
  /** Already formatted branches summary. */
  branchesLabel: string;
  /** Opens the member actions; omitted for the signed-in member. */
  onMorePress?: () => void;
}
