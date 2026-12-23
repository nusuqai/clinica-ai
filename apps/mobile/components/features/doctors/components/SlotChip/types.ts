import { Slot } from '@/apis/@types/doctors';

export interface SlotChipProps {
  slot: Slot;
  /** Toggle blocked / unblocked. Booked slots are not pressable. */
  onPress: () => void;
  disabled?: boolean;
}
