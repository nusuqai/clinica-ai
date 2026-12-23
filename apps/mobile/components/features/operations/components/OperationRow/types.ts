import { OperationListItem } from '@/apis/services/operations/types';

export interface OperationRowProps {
  operation: OperationListItem;
  onPress: () => void;
  /** Smaller row inside a card (patient file): no checklist / money line. */
  isCompact?: boolean;
}
