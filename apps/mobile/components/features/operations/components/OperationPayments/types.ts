import { OperationDetail } from '@/apis/services/operations/types';

export interface OperationPaymentsProps {
  operation: OperationDetail;
  /** Opens the "تسجيل دفعة" form; omitted when read-only. */
  onAddPayment?: () => void;
}
