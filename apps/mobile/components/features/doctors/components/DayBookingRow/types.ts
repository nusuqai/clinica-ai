import { DayBooking } from '@/apis/services/doctors/types';

export interface DayBookingRowProps {
  booking: DayBooking;
  /** Day-only days: lets staff set the patient's time. */
  onSetTime?: (time: string) => void;
  onPress: () => void;
}
