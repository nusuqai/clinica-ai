import { PatientPackageDetail } from '@/apis/services/patientPackages/types';

export interface AdjustBalancePanelProps {
  pkg: PatientPackageDetail;
  /** Called after a successful save or on cancel. */
  onClose: () => void;
}
