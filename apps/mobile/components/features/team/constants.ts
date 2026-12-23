import { PermissionKey } from '@/apis/services/auth/types';

export type PermissionScope = 'branch' | 'clinic';

/** Arabic-first labels and scope for every permission key (lib/permissions.ts on the web). */
export const PERMISSION_META: Record<PermissionKey, { label: string; scope: PermissionScope }> = {
  messages: { label: 'TEAM_PERM_MESSAGES', scope: 'clinic' },
  quick_replies: { label: 'TEAM_PERM_QUICK_REPLIES', scope: 'clinic' },
  appointments: { label: 'TEAM_PERM_APPOINTMENTS', scope: 'branch' },
  operations: { label: 'TEAM_PERM_OPERATIONS', scope: 'branch' },
  doctors: { label: 'TEAM_PERM_DOCTORS', scope: 'branch' },
  services: { label: 'TEAM_PERM_SERVICES', scope: 'branch' },
  offers: { label: 'TEAM_PERM_OFFERS', scope: 'branch' },
  patient_packages: { label: 'TEAM_PERM_PATIENT_PACKAGES', scope: 'branch' },
  patients: { label: 'TEAM_PERM_PATIENTS', scope: 'clinic' },
  medical_records: { label: 'TEAM_PERM_MEDICAL_RECORDS', scope: 'clinic' },
  agent: { label: 'TEAM_PERM_AGENT', scope: 'clinic' },
  whatsapp: { label: 'TEAM_PERM_WHATSAPP', scope: 'clinic' },
  clinic: { label: 'TEAM_PERM_CLINIC', scope: 'clinic' },
  branches: { label: 'TEAM_PERM_BRANCHES', scope: 'branch' },
  reports: { label: 'TEAM_PERM_REPORTS', scope: 'branch' },
};

export const SCOPE_LABEL: Record<PermissionScope, string> = {
  branch: 'TEAM_SCOPE_BRANCH',
  clinic: 'TEAM_SCOPE_CLINIC',
};
