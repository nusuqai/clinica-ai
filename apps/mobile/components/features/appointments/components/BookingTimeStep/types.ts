import { Control } from 'react-hook-form';
import { AvailableDay, DayAvailability } from '@/apis/services/appointments/types';
import { BookingFormValues } from '../../hooks/useBookingFlow';

interface QueryStatus<T> {
  data: T | undefined;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  refetch: () => void;
}

export interface BookingTimeStepProps {
  control: Control<BookingFormValues>;
  values: BookingFormValues;
  setValue: <K extends keyof BookingFormValues>(name: K, value: BookingFormValues[K]) => void;
  days: QueryStatus<AvailableDay[]>;
  day: QueryStatus<DayAvailability>;
}
