import { useRouter } from 'expo-router';
import { useGetAppointmentTreatmentRecordQuery } from '@/apis/services/medical';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useCanManageMedical from '../../hooks/useCanManageMedical';
import TreatmentRecordCard from '../TreatmentRecordCard';
import { AppointmentTreatmentSectionProps } from './types';

/** Appointment screen: the treatment record written for this visit. */
export default function AppointmentTreatmentSection({
  appointmentId,
  patientId,
  status,
}: AppointmentTreatmentSectionProps) {
  const router = useRouter();
  const canManage = useCanManageMedical();
  const {
    data: record,
    isLoading,
    isError,
    refetch,
  } = useGetAppointmentTreatmentRecordQuery(appointmentId, { skip: !canManage });

  if (!canManage) return null;

  const isCompleted = status === 'COMPLETED';
  const addRecord = () =>
    router.push({ pathname: '/medical/records/new', params: { patientId, appointmentId } });

  return (
    <SectionCard title="MED_VISIT_RECORD">
      {isLoading ? (
        <ListSkeleton rows={2} variant="row" hasAvatar={false} />
      ) : isError ? (
        <ErrorState isCompact onRetry={refetch} />
      ) : record ? (
        <TreatmentRecordCard
          record={record}
          isDateHidden
          onEdit={() =>
            router.push({ pathname: '/medical/records/[id]/edit', params: { id: record.id } })
          }
        />
      ) : (
        <EmptyState
          isCompact
          icon="clipboardList"
          title={isCompleted ? 'MED_NO_VISIT_RECORD' : 'MED_RECORD_COMPLETED_ONLY'}
          action={isCompleted ? { title: 'MED_ADD_RECORD', onPress: addRecord } : undefined}
        />
      )}
    </SectionCard>
  );
}
