import { AppointmentDetail } from '@/apis/services/appointments/types';

export interface AppointmentNotesSectionProps {
  appointment: AppointmentDetail;
  onEditDoctorNotes: () => void;
}
