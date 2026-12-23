import { ID } from '@/apis/@types/common';

export interface DoctorFiltersValue {
  specialtyId: ID | '';
  branchId: ID | '';
}

export interface DoctorFiltersProps {
  value: DoctorFiltersValue;
  onChange: (value: DoctorFiltersValue) => void;
  /** Single-branch clinics have nothing to filter by branch. */
  showBranch?: boolean;
}
