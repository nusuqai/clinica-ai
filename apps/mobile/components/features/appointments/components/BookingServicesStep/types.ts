import { BookingFormValues } from '../../hooks/useBookingFlow';

export interface BookingServicesStepProps {
  values: BookingFormValues;
  setValue: <K extends keyof BookingFormValues>(name: K, value: BookingFormValues[K]) => void;
}
