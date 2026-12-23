import { AppointmentDetail } from '@/apis/@types/appointments';

export interface AppointmentNotesSectionProps {
  appointment: AppointmentDetail;
  onEditDoctorNotes: () => void;
}
