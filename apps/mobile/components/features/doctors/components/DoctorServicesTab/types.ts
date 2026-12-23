import { ID } from '@/apis/@types/common';

export interface DoctorServicesTabProps {
  doctorId: ID;
  /** Read-only when the member can't manage doctors. */
  canEdit?: boolean;
}
