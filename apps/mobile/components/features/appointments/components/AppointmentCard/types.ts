import { AppointmentListItem } from '@/apis/services/appointments/types';

export interface AppointmentCardProps {
  appointment: AppointmentListItem;
  /** Admin board: show the doctor line. */
  showDoctor?: boolean;
  /** Doctor tab: show the patient's booking notes. */
  showPatientNotes?: boolean;
  onPress: () => void;
  /** Opens the actions sheet (long-press and the ⋮ button). */
  onActions?: () => void;
}
