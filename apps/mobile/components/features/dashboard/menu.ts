import type { Href } from 'expo-router';
import { iconsListType } from '@/@types/mainTypes';
import { PermissionKey, User } from '@/apis/services/auth/types';
import { hasAnyPermission } from '@/utils/permissions';

export interface MenuItem {
  key: string;
  /** Translation key. */
  label: string;
  /** Translation key. */
  description?: string;
  icon: iconsListType;
  href: Href;
  /** Any of these grants access. Omit for items everyone sees. */
  permissions?: PermissionKey[];
  isAdminOnly?: boolean;
  /** Hidden for single-doctor clinics. */
  isHiddenForSoloDoctor?: boolean;
}

export interface MenuGroup {
  /** Translation key. */
  title: string;
  items: MenuItem[];
}

/** Everything in the web dashboard sidebar that is not a bottom tab. */
export const ADMIN_MENU: MenuGroup[] = [
  {
    title: 'MENU_GROUP_CLINIC',
    items: [
      {
        key: 'operations',
        label: 'NAV_OPERATIONS',
        icon: 'syringe',
        href: '/operations',
        permissions: ['operations'],
      },
      {
        key: 'doctors',
        label: 'NAV_DOCTORS',
        icon: 'stethoscope',
        href: '/doctors',
        permissions: ['doctors'],
      },
      {
        key: 'catalog',
        label: 'NAV_SERVICES',
        description: 'NAV_SERVICES_DESCRIPTION',
        icon: 'sparkles',
        href: '/catalog',
        permissions: ['services', 'offers'],
      },
      {
        key: 'specialties',
        label: 'NAV_SPECIALTIES',
        icon: 'tags',
        href: '/catalog/specialties',
        permissions: ['clinic'],
        isHiddenForSoloDoctor: true,
      },
      {
        key: 'branches',
        label: 'NAV_BRANCHES',
        icon: 'mapPin',
        href: '/branches',
        permissions: ['clinic', 'branches'],
      },
      {
        key: 'reports',
        label: 'NAV_REPORTS',
        icon: 'chartColumn',
        href: '/reports',
        permissions: ['reports'],
      },
    ],
  },
  {
    title: 'MENU_GROUP_WHATSAPP',
    items: [
      {
        key: 'automation',
        label: 'NAV_WHATSAPP_AUTOMATION',
        icon: 'bellRing',
        href: '/whatsapp/automation',
        permissions: ['whatsapp'],
      },
      {
        key: 'configuration',
        label: 'NAV_WHATSAPP_CONFIGURATION',
        icon: 'keyRound',
        href: '/whatsapp/configuration',
        permissions: ['whatsapp'],
      },
      { key: 'my-whatsapp', label: 'NAV_MY_WHATSAPP', icon: 'smartphone', href: '/my-whatsapp' },
    ],
  },
  {
    title: 'MENU_GROUP_AI',
    items: [
      {
        key: 'knowledge',
        label: 'NAV_KNOWLEDGE',
        icon: 'bookOpen',
        href: '/knowledge',
        permissions: ['agent'],
      },
      { key: 'ai', label: 'NAV_AI_SETTINGS', icon: 'bot', href: '/ai', permissions: ['agent'] },
    ],
  },
  {
    title: 'MENU_GROUP_ADMINISTRATION',
    items: [
      { key: 'team', label: 'NAV_TEAM', icon: 'shieldCheck', href: '/team', isAdminOnly: true },
      {
        key: 'assistant',
        label: 'NAV_ASSISTANT',
        icon: 'bot',
        href: '/assistant',
        isAdminOnly: true,
      },
      {
        key: 'clinic',
        label: 'NAV_CLINIC_INFO',
        icon: 'building2',
        href: '/clinic',
        permissions: ['clinic'],
      },
    ],
  },
];

export const DOCTOR_MENU: MenuGroup[] = [
  {
    title: 'MENU_GROUP_WORK',
    items: [
      { key: 'operations', label: 'NAV_OPERATIONS', icon: 'syringe', href: '/operations' },
      { key: 'my-whatsapp', label: 'NAV_MY_WHATSAPP', icon: 'smartphone', href: '/my-whatsapp' },
    ],
  },
];

/** Groups with only the items this member may open; empty groups are dropped. */
export function filterMenu(groups: MenuGroup[], user: User | null): MenuGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (!user) return false;
        if (item.isAdminOnly && user.role !== 'ADMIN') return false;
        if (item.isHiddenForSoloDoctor && user.clinic.kind === 'SOLO_DOCTOR') return false;
        return !item.permissions || hasAnyPermission(user, item.permissions);
      }),
    }))
    .filter((group) => group.items.length > 0);
}

/**
 * Order of landing areas for staff without the `reports` permission
 * (PERMISSION_HOME on the web), shown as shortcuts on the home tab.
 */
export const PERMISSION_SHORTCUTS: MenuItem[] = [
  {
    key: 'messages',
    label: 'NAV_MESSAGES',
    icon: 'messageSquare',
    href: '/admin/inbox',
    permissions: ['messages'],
  },
  {
    key: 'appointments',
    label: 'NAV_APPOINTMENTS',
    icon: 'calendarDays',
    href: '/admin/appointments',
    permissions: ['appointments'],
  },
  {
    key: 'operations',
    label: 'NAV_OPERATIONS',
    icon: 'syringe',
    href: '/operations',
    permissions: ['operations'],
  },
  {
    key: 'patients',
    label: 'NAV_PATIENTS',
    icon: 'heartPulse',
    href: '/admin/patients',
    permissions: ['patients'],
  },
  {
    key: 'doctors',
    label: 'NAV_DOCTORS',
    icon: 'stethoscope',
    href: '/doctors',
    permissions: ['doctors'],
  },
  {
    key: 'services',
    label: 'NAV_SERVICES',
    icon: 'sparkles',
    href: '/catalog',
    permissions: ['services', 'offers'],
  },
  {
    key: 'knowledge',
    label: 'NAV_KNOWLEDGE',
    icon: 'bookOpen',
    href: '/knowledge',
    permissions: ['agent'],
  },
  {
    key: 'automation',
    label: 'NAV_WHATSAPP_AUTOMATION',
    icon: 'bellRing',
    href: '/whatsapp/automation',
    permissions: ['whatsapp'],
  },
  {
    key: 'clinic',
    label: 'NAV_CLINIC_INFO',
    icon: 'building2',
    href: '/clinic',
    permissions: ['clinic'],
  },
  {
    key: 'branches',
    label: 'NAV_BRANCHES',
    icon: 'mapPin',
    href: '/branches',
    permissions: ['branches'],
  },
];
