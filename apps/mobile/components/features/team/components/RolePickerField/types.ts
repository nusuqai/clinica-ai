import { ID } from '@/apis/@types/common';
import { AssignableRole } from '@/apis/@types/team';

export interface RolePickerValue {
  role: AssignableRole;
  clinicRoleId: ID | null;
}

export interface RolePickerFieldProps {
  value: RolePickerValue;
  onChange: (value: RolePickerValue) => void;
  /** Translation key. */
  error?: string;
}
