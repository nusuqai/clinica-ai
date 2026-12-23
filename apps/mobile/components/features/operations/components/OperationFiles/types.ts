import { OperationDetail } from '@/apis/services/operations/types';

export interface OperationFilesProps {
  operation: OperationDetail;
  canEdit: boolean;
}
