import useSession from '@/hooks/useSession';

/**
 * Medical records are open to doctors (their own patients, scoped by the
 * backend) and to admins/staff holding `medical_records`.
 */
export default function useCanManageMedical(): boolean {
  const { isDoctor, can } = useSession();
  return isDoctor || can('medical_records');
}
