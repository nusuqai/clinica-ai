import { OperationPatient } from '@/apis/services/operations/types';

export interface PatientPickerProps {
  value: OperationPatient | null;
  onChange: (patient: OperationPatient | null) => void;
  /** Translation key. */
  error?: string;
}
