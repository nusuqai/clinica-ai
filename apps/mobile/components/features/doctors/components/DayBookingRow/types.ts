import { DayBooking } from '@/apis/@types/doctors';

export interface DayBookingRowProps {
  booking: DayBooking;
  /** Day-only days: lets staff set the patient's time. */
  onSetTime?: (time: string) => void;
  onPress: () => void;
}
