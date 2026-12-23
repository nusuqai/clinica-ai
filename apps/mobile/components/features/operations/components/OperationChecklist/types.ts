import { OperationDetail } from '@/apis/@types/operations';

export interface OperationChecklistProps {
  operation: OperationDetail;
  canEdit: boolean;
}
