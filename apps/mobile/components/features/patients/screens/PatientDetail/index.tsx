import { useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { CreatePatientOutcome } from '@/apis/services/patients/types';
import { useGetPatientQuery } from '@/apis/services/patients';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Icon, IconButton, ListSkeleton, QueryState, Text } from '@/components/shared/ui';
import { PatientAppointmentsSection } from '@/components/features/appointments';
import {
  PatientHealthProfileSection,
  PatientTreatmentSection,
} from '@/components/features/medical';
import { PatientOperationsSection } from '@/components/features/operations';
import { PatientPackagesSection } from '@/components/features/patientPackages';
import useSession from '@/hooks/useSession';
import PatientHeaderCard from '../../components/PatientHeaderCard';
import styles from './styles';

const OUTCOME_MESSAGES: Record<CreatePatientOutcome, { text: string; isWarning?: boolean }> = {
  CREATED: { text: 'PATIENT_OUTCOME_CREATED' },
  INVITED: { text: 'PATIENT_OUTCOME_INVITED' },
  LINKED: { text: 'PATIENT_OUTCOME_LINKED' },
  EMAIL_ERROR: { text: 'PATIENT_OUTCOME_EMAIL_ERROR', isWarning: true },
};

/** Patient file: identity, contact, packages, operations, health profile, treatment history. */
export default function PatientDetail() {
  const router = useRouter();
  const { id, outcome } = useLocalSearchParams<{ id: string; outcome?: CreatePatientOutcome }>();
  const { can } = useSession();
  const { data: patient, isLoading, isError, refetch } = useGetPatientQuery(id);
  const [isNoticeVisible, setIsNoticeVisible] = useState(!!outcome);
  const notice = outcome ? OUTCOME_MESSAGES[outcome] : undefined;

  return (
    <ScreenWrapper variant="main" isScrollable>
      <Stack.Screen
        options={{
          title: patient?.fullName,
          headerRight: can('patients')
            ? () => (
                <IconButton
                  icon="pencil"
                  accessibilityLabel="EDIT"
                  onPress={() => router.push({ pathname: '/patients/[id]/edit', params: { id } })}
                />
              )
            : undefined,
        }}
      />
      {isNoticeVisible && !!notice && (
        <View style={[styles.notice, notice.isWarning && styles.noticeWarning]}>
          <Icon
            name={notice.isWarning ? 'circleAlert' : 'circleCheck'}
            size={18}
            color={notice.isWarning ? 'warning' : 'success'}
          />
          <Text
            variant="sm"
            color={notice.isWarning ? 'warning' : 'success'}
            style={styles.noticeText}
          >
            {notice.text}
          </Text>
          <IconButton
            icon="closeIcon"
            onPress={() => setIsNoticeVisible(false)}
            accessibilityLabel="CLOSE"
          />
        </View>
      )}
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<ListSkeleton rows={4} variant="row" />}
      >
        {!!patient && (
          <View style={styles.sections}>
            <PatientHeaderCard patient={patient} />
            {/* Each section checks its own permission and hides itself without it. */}
            <PatientAppointmentsSection patientId={patient.id} />
            <PatientPackagesSection patientId={patient.id} />
            <PatientOperationsSection patientId={patient.id} />
            <PatientHealthProfileSection patientId={patient.id} />
            <PatientTreatmentSection patientId={patient.id} />
          </View>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
