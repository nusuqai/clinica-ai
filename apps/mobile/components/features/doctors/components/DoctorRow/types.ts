import { DoctorListItem } from '@/apis/@types/doctors';

export interface DoctorRowProps {
  doctor: DoctorListItem;
  onPress: () => void;
  /** Opens the ⋮ actions menu. Hidden when not set. */
  onMorePress?: () => void;
}
