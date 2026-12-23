import { AppointmentPatient } from '@/apis/services/appointments/types';

export interface PatientInfoSectionProps {
  patient: AppointmentPatient;
  /** Show the link to the full patient file. */
  canOpenFile: boolean;
}
