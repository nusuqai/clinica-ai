import { BranchOption } from '@/apis/@types/lookups';
import { BookingFormValues } from '../../hooks/useBookingFlow';

export interface BookingDoctorStepProps {
  values: BookingFormValues;
  branches: BranchOption[];
  setValue: <K extends keyof BookingFormValues>(name: K, value: BookingFormValues[K]) => void;
}
