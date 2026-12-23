import { DoctorListItem } from '@/apis/services/doctors/types';

export interface DoctorRowProps {
  doctor: DoctorListItem;
  onPress: () => void;
  /** Opens the ⋮ actions menu. Hidden when not set. */
  onMorePress?: () => void;
}
