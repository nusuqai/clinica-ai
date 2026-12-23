import { OperationDetail } from '@/apis/services/operations/types';

export interface OperationSummaryCardProps {
  operation: OperationDetail;
  onOpenPatient: () => void;
  /** Set when the case is linked to a conversation. */
  onOpenConversation?: () => void;
}
