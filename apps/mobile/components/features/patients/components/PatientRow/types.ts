import { PatientListItem } from '@/apis/@types/patients';

export interface PatientRowProps {
  patient: PatientListItem;
  /** Doctors see the last visit and its status instead of the appointment count. */
  showLastAppointment?: boolean;
  onPress: () => void;
}
