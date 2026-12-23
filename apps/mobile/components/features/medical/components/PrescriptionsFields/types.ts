import { Control, UseFieldArrayReturn } from 'react-hook-form';
import { TreatmentRecordFormValues } from '../../hooks/useTreatmentRecordForm';

export interface PrescriptionsFieldsProps {
  control: Control<TreatmentRecordFormValues>;
  fieldArray: UseFieldArrayReturn<TreatmentRecordFormValues, 'prescriptions'>;
}
