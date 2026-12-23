import { Control, UseFieldArrayReturn } from 'react-hook-form';
import { ServiceFormValues } from '../../hooks/useServiceForm';

export interface ServiceTiersFieldsProps {
  control: Control<ServiceFormValues>;
  tiers: UseFieldArrayReturn<ServiceFormValues, 'tiers'>;
}
