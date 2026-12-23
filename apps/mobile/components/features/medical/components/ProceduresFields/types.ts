import { Control, UseFieldArrayReturn } from 'react-hook-form';
import { TreatmentRecordFormValues } from '../../hooks/useTreatmentRecordForm';

export interface ProceduresFieldsProps {
  control: Control<TreatmentRecordFormValues>;
  fieldArray: UseFieldArrayReturn<TreatmentRecordFormValues, 'procedures'>;
}
