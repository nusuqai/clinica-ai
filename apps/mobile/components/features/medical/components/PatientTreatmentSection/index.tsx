import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useGetPatientTreatmentRecordsQuery } from '@/apis/services/medical';
import { Button, EmptyState, ErrorState, Icon, ListSkeleton, Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { formatDayDate } from '@/utils/format';
import useCanManageMedical from '../../hooks/useCanManageMedical';
import TreatmentRecordCard from '../TreatmentRecordCard';
import { PatientTreatmentSectionProps } from './types';
import styles from './styles';

/** Patient file: timeline of treatment records, newest first. */
export default function PatientTreatmentSection({ patientId }: PatientTreatmentSectionProps) {
  const router = useRouter();
  const canManage = useCanManageMedical();
  const { data, isLoading, isError, refetch } = useGetPatientTreatmentRecordsQuery(patientId, {
    skip: !canManage,
  });

  if (!canManage) return null;

  const addRecord = (appointmentId?: string) =>
    router.push({
      pathname: '/medical/records/new',
      params: appointmentId ? { patientId, appointmentId } : { patientId },
    });

  const records = data?.records ?? [];
  const pendingVisits = data?.visitsWithoutRecord ?? [];

  return (
    <SectionCard
      title="MED_TREATMENT_HISTORY"
      action={{ title: 'MED_ADD_RECORD', icon: 'plus', onPress: () => addRecord() }}
    >
      {isLoading ? (
        <ListSkeleton rows={3} variant="row" hasAvatar={false} />
      ) : isError ? (
        <ErrorState isCompact onRetry={refetch} />
      ) : (
        <View>
          {pendingVisits.length > 0 && (
            <View style={styles.pending}>
              <Text variant="sm" fontFamily="font600" color="warning">
                MED_VISITS_WITHOUT_RECORD
              </Text>
              {pendingVisits.map((visit) => (
                <View key={visit.appointmentId} style={styles.pendingRow}>
                  <Icon name="calendarCheck" size={16} color="warning" />
                  <Text variant="sm" color="body" autoTranslate={false} style={styles.pendingText}>
                    {`${formatDayDate(visit.date)} · ${visit.doctorName}`}
                  </Text>
                  <Button
                    size="sm"
                    variant="link"
                    title="MED_ADD_RECORD"
                    onPress={() => addRecord(visit.appointmentId)}
                  />
                </View>
              ))}
            </View>
          )}
          {records.length ? (
            <View style={styles.timeline}>
              {records.map((record, index) => (
                <View key={record.id} style={styles.entry}>
                  <View style={styles.rail}>
                    <View style={styles.dot} />
                    {index < records.length - 1 && <View style={styles.railLine} />}
                  </View>
                  <View style={styles.entryBody}>
                    <TreatmentRecordCard
                      record={record}
                      onEdit={() =>
                        router.push({
                          pathname: '/medical/records/[id]/edit',
                          params: { id: record.id },
                        })
                      }
                    />
                  </View>
                </View>
              ))}
            </View>
          ) : (
            !pendingVisits.length && (
              <EmptyState
                isCompact
                icon="clipboardList"
                title="MED_NO_RECORDS"
                description="MED_NO_RECORDS_DESCRIPTION"
              />
            )
          )}
        </View>
      )}
    </SectionCard>
  );
}
