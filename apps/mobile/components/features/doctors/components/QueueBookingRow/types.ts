import { QueueBooking } from '@/apis/@types/doctors';

export interface QueueBookingRowProps {
  booking: QueueBooking;
  /** The number used for this queue (booking order or arrival order). */
  queueNumber: number | null;
  isCurrent: boolean;
  canManage: boolean;
  /** Disables the buttons while a queue action is running. */
  isBusy?: boolean;
  onCheckIn: () => void;
  onSkip: () => void;
  onRecall: () => void;
  onPress: () => void;
}
