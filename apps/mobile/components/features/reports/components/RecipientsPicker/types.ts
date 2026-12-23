import { ID } from '@/apis/@types/common';
import { DataReportRecipient } from '@/apis/services/reports/types';

export interface RecipientsPickerProps {
  candidates: DataReportRecipient[];
  selectedIds: ID[];
  onToggle: (memberId: ID) => void;
}
