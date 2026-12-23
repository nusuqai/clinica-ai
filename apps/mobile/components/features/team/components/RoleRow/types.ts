import { ClinicRole } from '@/apis/@types/team';

export interface RoleRowProps {
  role: ClinicRole;
  onPress: () => void;
}
