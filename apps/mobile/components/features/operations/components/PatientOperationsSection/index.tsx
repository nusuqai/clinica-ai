import { Fragment } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useGetPatientOperationsQuery } from '@/apis/services/operations';
import { EmptyState, ListSkeleton, QueryState } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import OperationRow from '../OperationRow';
import { PatientOperationsSectionProps } from './types';
import styles from './styles';

/** "العمليات" card in the patient file (needs `operations`). */
export default function PatientOperationsSection({ patientId }: PatientOperationsSectionProps) {
  const router = useRouter();
  const { can } = useSession();
  const canManage = can('operations');
  const { data, isLoading, isError, refetch } = useGetPatientOperationsQuery(patientId, {
    skip: !canManage,
  });

  if (!canManage) return null;

  return (
    <SectionCard
      title="OPS_SECTION_TITLE"
      action={{
        title: 'OPS_NEW',
        icon: 'plus',
        onPress: () => router.push({ pathname: '/operations/new', params: { patientId } }),
      }}
    >
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        isCompact
        isEmpty={!data?.length}
        loading={<ListSkeleton rows={2} variant="row" hasAvatar={false} />}
        empty={<EmptyState isCompact icon="syringe" title="OPS_PATIENT_EMPTY" />}
      >
        {data?.map((operation, index) => (
          <Fragment key={operation.id}>
            {index > 0 && <View style={styles.divider} />}
            <OperationRow
              operation={operation}
              isCompact
              onPress={() =>
                router.push({ pathname: '/operations/[id]', params: { id: operation.id } })
              }
            />
          </Fragment>
        ))}
      </QueryState>
    </SectionCard>
  );
}
