import { ID } from '@/apis/@types/common';

export interface ReminderSheetProps {
  isVisible: boolean;
  onClose: () => void;
  conversationId: ID;
}

export type ReminderPreset = 'IN_1H' | 'IN_3H' | 'TOMORROW_9' | 'NEXT_WEEK' | 'CUSTOM';
