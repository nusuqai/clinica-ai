import { Fragment } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { t } from 'i18next';
import { useGetAppointmentQuery } from '@/apis/services/appointments';
import { AppointmentTreatmentSection } from '@/components/features/medical';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Badge, Button, IconButton, ListSkeleton, QueryState, Text } from '@/components/shared/ui';
import { APPOINTMENT_STATUS_META } from '@/constants/StatusMeta';
import useSession from '@/hooks/useSession';
import { formatDateTime, formatDayDate } from '@/utils/format';
import AppointmentInfoSection from '../../components/AppointmentInfoSection';
import AppointmentItemsSection from '../../components/AppointmentItemsSection';
import AppointmentNotesSection from '../../components/AppointmentNotesSection';
import AttachmentsSection from '../../components/AttachmentsSection';
import FeedbackSection from '../../components/FeedbackSection';
import PatientInfoSection from '../../components/PatientInfoSection';
import { STATUS_ACTIONS, STATUS_TRANSITIONS } from '../../constants';
import useAppointmentActions from '../../hooks/useAppointmentActions';
import styles from './styles';

/** One appointment: status and actions, time, services, notes, patient, record, files, rating. */
export default function AppointmentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDoctor, can } = useSession();
  const { data: appointment, isLoading, isError, refetch } = useGetAppointmentQuery(id);
  const { changeStatus, editDoctorNotes, openActions, isUpdating } = useAppointmentActions();

  const transitions = appointment ? STATUS_TRANSITIONS[appointment.status] : [];
  const [primaryAction, ...secondaryActions] = transitions;
  const meta = appointment ? APPOINTMENT_STATUS_META[appointment.status] : undefined;

  return (
    <ScreenWrapper variant="main" isScrollable>
      <Stack.Screen
        options={{
          headerRight: appointment
            ? () => (
                <IconButton
                  icon="ellipsisVertical"
                  accessibilityLabel="MORE_ACTIONS"
                  onPress={() =>
                    openActions(
                      {
                        id: appointment.id,
                        status: appointment.status,
                        patientName: appointment.patient.fullName,
                        doctorNotes: appointment.doctorNotes,
                      },
                      { hasNotes: true }
                    )
                  }
                />
              )
            : undefined,
        }}
      />
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<ListSkeleton rows={4} variant="card" hasAvatar={false} />}
      >
        {!!appointment && !!meta && (
          <Fragment>
            <View style={styles.hero}>
              <View style={styles.heroTop}>
                <Badge label={meta.label} tone={meta.tone} size="md" />
                <Text variant="xsm" color="caption" autoTranslate={false}>
                  {`${t('APPT_BOOKED_AT')} ${formatDateTime(appointment.createdAt)}`}
                </Text>
              </View>
              <View style={styles.heroTitle}>
                <Text variant="H3" autoTranslate={false} numberOfLines={1}>
                  {appointment.patient.fullName}
                </Text>
                {!!appointment.bookingDate && (
                  <Text variant="sm" color="body" autoTranslate={false}>
                    {formatDayDate(appointment.bookingDate)}
                  </Text>
                )}
              </View>
              {!!primaryAction && (
                <Button
                  title={
                    primaryAction === 'COMPLETED'
                      ? 'APPT_COMPLETE_VISIT'
                      : STATUS_ACTIONS[primaryAction].label
                  }
                  isFullWidth
                  isLoading={isUpdating}
                  onPress={() => changeStatus(appointment.id, primaryAction)}
                />
              )}
              {secondaryActions.length > 0 && (
                <View style={styles.secondaryActions}>
                  {secondaryActions.map((status) => (
                    <View key={status} style={styles.secondaryAction}>
                      <Button
                        size="sm"
                        variant={STATUS_ACTIONS[status].isDestructive ? 'ghost' : 'outlined'}
                        title={
                          status === 'COMPLETED'
                            ? 'APPT_COMPLETE_VISIT'
                            : STATUS_ACTIONS[status].label
                        }
                        isFullWidth
                        disabled={isUpdating}
                        onPress={() => changeStatus(appointment.id, status)}
                      />
                    </View>
                  ))}
                </View>
              )}
            </View>

            <AppointmentInfoSection appointment={appointment} />
            <AppointmentItemsSection appointment={appointment} />
            <AppointmentNotesSection
              appointment={appointment}
              onEditDoctorNotes={() => editDoctorNotes(appointment.id, appointment.doctorNotes)}
            />
            <PatientInfoSection
              patient={appointment.patient}
              canOpenFile={isDoctor || can('patients')}
            />
            <AppointmentTreatmentSection
              appointmentId={appointment.id}
              patientId={appointment.patientId}
              status={appointment.status}
            />
            <AttachmentsSection
              appointmentId={appointment.id}
              attachments={appointment.attachments}
            />
            {!!appointment.feedback && <FeedbackSection feedback={appointment.feedback} />}
          </Fragment>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
