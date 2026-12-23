import { useSelector } from 'react-redux';
import { RootState } from '@/redux';
import { PermissionKey, User } from '@/apis/services/auth/types';
import { hasPermission } from '@/utils/permissions';

interface UseSessionReturn {
  user: User | null;
  isAdmin: boolean;
  isDoctor: boolean;
  /** True for ADMIN, or STAFF whose role grants `key`. */
  can: (key: PermissionKey) => boolean;
}

/** The signed-in staff member and their permissions. */
export default function useSession(): UseSessionReturn {
  const user = useSelector((state: RootState) => state.auth.userData) ?? null;

  return {
    user,
    isAdmin: user?.role === 'ADMIN',
    isDoctor: user?.role === 'DOCTOR',
    can: (key: PermissionKey) => hasPermission(user, key),
  };
}
