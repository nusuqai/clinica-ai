import { TreatmentRecord } from '@/apis/services/medical/types';

export interface TreatmentRecordCardProps {
  record: TreatmentRecord;
  /** Hidden when the viewer can't edit. */
  onEdit?: () => void;
  /** Hide the visit date header (inside the appointment screen). */
  isDateHidden?: boolean;
}
