import { Control } from 'react-hook-form';
import { BookingFormValues } from '../../hooks/useBookingFlow';

export interface BookingPatientStepProps {
  control: Control<BookingFormValues>;
  values: BookingFormValues;
  setValue: <K extends keyof BookingFormValues>(name: K, value: BookingFormValues[K]) => void;
}
