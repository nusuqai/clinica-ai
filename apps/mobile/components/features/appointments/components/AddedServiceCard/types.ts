import { AddableService } from '@/apis/services/appointments/types';
import { AddedServiceState } from '../../hooks/useCompleteVisit';

export interface AddedServiceCardProps {
  item: AddedServiceState;
  /** Services that can still be picked for this row. */
  options: AddableService[];
  /** The picked service, when any. */
  service: AddableService | undefined;
  onChange: (patch: Partial<AddedServiceState>) => void;
  onRemove: () => void;
  /** Translation key. */
  error?: string;
}
