import { OperationDetail } from '@/apis/@types/operations';

export interface OperationPaymentsProps {
  operation: OperationDetail;
  /** Opens the "تسجيل دفعة" form; omitted when read-only. */
  onAddPayment?: () => void;
}
