import { ID } from '@/apis/@types/common';
import { HistorySync } from '@/apis/services/whatsapp/types';

export interface HistorySyncPanelProps {
  numberId: ID;
  /** State from the numbers list, shown until the live state loads. */
  initial: HistorySync | null;
}
