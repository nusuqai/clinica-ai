import { OperationDetail } from '@/apis/@types/operations';

export interface OperationSummaryCardProps {
  operation: OperationDetail;
  onOpenPatient: () => void;
  /** Set when the case is linked to a conversation. */
  onOpenConversation?: () => void;
}
