import { ID } from '@/apis/@types/common';

export interface AppointmentFilterValues {
  doctorId?: ID;
  branchId?: ID;
  /** "YYYY-MM-DD". */
  date?: string;
}

export interface AppointmentFiltersProps {
  value: AppointmentFilterValues;
  onChange: (value: AppointmentFilterValues) => void;
  /** Doctor tab: only the date filter. */
  isDateOnly?: boolean;
}
