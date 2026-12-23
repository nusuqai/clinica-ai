import { ID, TimeString } from '@/apis/@types/common';

export interface DayTimeEditorProps {
  appointmentId: ID;
  /** Current time, or null when none is set. */
  scheduledTime: TimeString | null;
}
