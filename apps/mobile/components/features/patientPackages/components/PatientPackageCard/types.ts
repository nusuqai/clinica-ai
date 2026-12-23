import { PatientPackage } from '@/apis/@types/patientPackages';

export interface PatientPackageCardProps {
  pkg: PatientPackage;
  onPress: () => void;
}
