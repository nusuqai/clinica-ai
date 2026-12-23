import { Specialty } from '@/apis/services/specialties/types';

export interface SpecialtyRowProps {
  specialty: Specialty;
  onRename: () => void;
  onDelete: () => void;
}
