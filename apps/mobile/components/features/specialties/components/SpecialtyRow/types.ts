import { Specialty } from '@/apis/@types/specialties';

export interface SpecialtyRowProps {
  specialty: Specialty;
  onRename: () => void;
  onDelete: () => void;
}
