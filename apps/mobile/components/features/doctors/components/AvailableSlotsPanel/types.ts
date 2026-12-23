import { ID } from '@/apis/@types/common';

export interface AvailableSlotsPanelProps {
  doctorId: ID;
  /** Block / unblock slots and set day-only times. */
  canManage: boolean;
}
