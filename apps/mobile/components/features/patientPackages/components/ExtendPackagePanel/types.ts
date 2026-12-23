import { PatientPackageDetail } from '@/apis/services/patientPackages/types';

export interface ExtendPackagePanelProps {
  pkg: PatientPackageDetail;
  /** Called after a successful save or on cancel. */
  onClose: () => void;
}
