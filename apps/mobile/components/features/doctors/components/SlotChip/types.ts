import { Slot } from '@/apis/services/doctors/types';

export interface SlotChipProps {
  slot: Slot;
  /** Toggle blocked / unblocked. Booked slots are not pressable. */
  onPress: () => void;
  disabled?: boolean;
}
