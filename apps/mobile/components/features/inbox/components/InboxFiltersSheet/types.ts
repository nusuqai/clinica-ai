import { Channel, ID } from '@/apis/@types/common';

export interface InboxFilters {
  channel?: Channel;
  labelId?: ID;
}

export interface InboxFiltersSheetProps {
  isVisible: boolean;
  onClose: () => void;
  value: InboxFilters;
  onApply: (filters: InboxFilters) => void;
}
