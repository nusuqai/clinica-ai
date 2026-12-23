import { AppointmentStatus, ID } from '@/apis/@types/common';

export interface AppointmentTreatmentSectionProps {
  appointmentId: ID;
  patientId: ID;
  status: AppointmentStatus;
}
