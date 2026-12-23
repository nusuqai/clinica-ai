import { PatientPackage } from '@/apis/services/patientPackages/types';

export interface PatientPackageCardProps {
  pkg: PatientPackage;
  onPress: () => void;
}
