import type { Href } from 'expo-router';
import { PermissionKey, User } from '@/apis/services/auth/types';

/** ADMIN holds every permission; STAFF holds what their clinic role grants. */
export function hasPermission(user: User | null | undefined, key: PermissionKey): boolean {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role === 'STAFF') return user.permissions.includes(key);
  return false;
}

export function hasAnyPermission(user: User | null | undefined, keys: PermissionKey[]): boolean {
  return keys.some((key) => hasPermission(user, key));
}

/** Where a signed-in user lands after login or app start. */
export function getHomeRoute(user: User): Href {
  return user.role === 'DOCTOR' ? '/doctor/home' : '/admin/home';
}
