import { ID } from '@/apis/@types/common';

export interface AvailabilityRulesPanelProps {
  doctorId: ID;
  /** Add, edit, toggle, generate and delete rules. */
  canManage: boolean;
}
