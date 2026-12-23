import { PatientPackageDetail } from '@/apis/@types/patientPackages';

export interface AdjustBalancePanelProps {
  pkg: PatientPackageDetail;
  /** Called after a successful save or on cancel. */
  onClose: () => void;
}
