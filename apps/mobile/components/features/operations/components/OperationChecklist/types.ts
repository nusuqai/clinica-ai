import { OperationDetail } from '@/apis/services/operations/types';

export interface OperationChecklistProps {
  operation: OperationDetail;
  canEdit: boolean;
}
