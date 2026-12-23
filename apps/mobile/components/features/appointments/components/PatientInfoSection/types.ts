import { AppointmentPatient } from '@/apis/@types/appointments';

export interface PatientInfoSectionProps {
  patient: AppointmentPatient;
  /** Show the link to the full patient file. */
  canOpenFile: boolean;
}
