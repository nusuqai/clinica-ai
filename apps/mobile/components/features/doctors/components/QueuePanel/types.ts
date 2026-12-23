import { ID } from '@/apis/@types/common';

export interface QueuePanelProps {
  doctorId: ID;
  /** Run the queue (start, next, skip, check-in, recall, settings). */
  canManage: boolean;
}
