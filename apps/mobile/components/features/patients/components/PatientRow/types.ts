import { PatientListItem } from '@/apis/services/patients/types';

export interface PatientRowProps {
  patient: PatientListItem;
  /** Doctors see the last visit and its status instead of the appointment count. */
  showLastAppointment?: boolean;
  onPress: () => void;
}
