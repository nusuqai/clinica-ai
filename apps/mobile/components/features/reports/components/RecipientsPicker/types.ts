import { ID } from '@/apis/@types/common';
import { DataReportRecipient } from '@/apis/@types/reports';

export interface RecipientsPickerProps {
  candidates: DataReportRecipient[];
  selectedIds: ID[];
  onToggle: (memberId: ID) => void;
}
