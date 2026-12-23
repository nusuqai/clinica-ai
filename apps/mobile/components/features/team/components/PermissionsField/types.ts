import { PermissionKey } from '@/apis/services/auth/types';

export interface PermissionsFieldProps {
  value: PermissionKey[];
  onChange: (value: PermissionKey[]) => void;
  /** Translation key. */
  error?: string;
}
