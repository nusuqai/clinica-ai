import { ClinicRole } from '@/apis/services/team/types';

export interface RoleRowProps {
  role: ClinicRole;
  onPress: () => void;
}
