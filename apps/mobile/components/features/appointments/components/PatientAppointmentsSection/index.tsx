import { Fragment } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { useGetPatientAppointmentsQuery } from '@/apis/services/appointments';
import { Badge, EmptyState, ErrorState, ListRow, ListSkeleton } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { APPOINTMENT_STATUS_META } from '@/constants/StatusMeta';
import useSession from '@/hooks/useSession';
import { formatDayDate } from '@/utils/format';
import { getAppointmentTimeLabel } from '../../constants';
import { PatientAppointmentsSectionProps } from './types';
import styles from './styles';

const RECENT_LIMIT = 5;

/** Patient file: the latest appointments, with a "book appointment" action. */
export default function PatientAppointmentsSection({ patientId }: PatientAppointmentsSectionProps) {
  const router = useRouter();
  const { isDoctor, can } = useSession();
  const { data, isLoading, isError, refetch } = useGetPatientAppointmentsQuery({
    patientId,
    limit: RECENT_LIMIT,
  });
  const canBook = !isDoctor && can('appointments');

  return (
    <SectionCard
      title="APPT_PATIENT_SECTION_TITLE"
      action={
        canBook
          ? {
              title: 'APPT_BOOK',
              icon: 'calendarPlus',
              onPress: () => router.push({ pathname: '/appointments/new', params: { patientId } }),
            }
          : undefined
      }
    >
      {isLoading ? (
        <ListSkeleton rows={3} variant="row" hasAvatar={false} />
      ) : isError ? (
        <ErrorState isCompact onRetry={refetch} />
      ) : data?.length ? (
        data.map((appointment, index) => {
          const meta = APPOINTMENT_STATUS_META[appointment.status];
          const time = getAppointmentTimeLabel(appointment);
          return (
            <Fragment key={appointment.id}>
              {index > 0 && <View style={styles.divider} />}
              <ListRow
                title={
                  appointment.bookingDate
                    ? formatDayDate(appointment.bookingDate)
                    : t('APPT_NO_DATE')
                }
                subtitle={
                  appointment.doctor.specialtyName
                    ? `${appointment.doctor.fullName} · ${appointment.doctor.specialtyName}`
                    : appointment.doctor.fullName
                }
                meta={time || undefined}
                trailing={<Badge label={meta.label} tone={meta.tone} />}
                onPress={() =>
                  router.push({ pathname: '/appointments/[id]', params: { id: appointment.id } })
                }
              />
            </Fragment>
          );
        })
      ) : (
        <EmptyState isCompact icon="calendarDays" title="APPT_PATIENT_EMPTY" />
      )}
    </SectionCard>
  );
}
