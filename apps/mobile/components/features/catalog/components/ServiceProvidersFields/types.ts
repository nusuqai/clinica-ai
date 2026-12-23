import { Control, UseFieldArrayReturn } from 'react-hook-form';
import { DoctorOption } from '@/apis/services/lookups/types';
import { ServiceFormValues } from '../../hooks/useServiceForm';

export interface ServiceProvidersFieldsProps {
  control: Control<ServiceFormValues>;
  providers: UseFieldArrayReturn<ServiceFormValues, 'providers'>;
  /** Current values, to hide doctors already picked in other rows. */
  selected: ServiceFormValues['providers'];
  doctors: DoctorOption[];
  isLoadingDoctors: boolean;
}
