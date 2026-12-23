import { OperationPatient } from '@/apis/@types/operations';

export interface PatientPickerProps {
  value: OperationPatient | null;
  onChange: (patient: OperationPatient | null) => void;
  /** Translation key. */
  error?: string;
}
