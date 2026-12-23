import { t } from 'i18next';
import { Avatar, Badge, ListRow } from '@/components/shared/ui';
import { APPOINTMENT_STATUS_META } from '@/constants/StatusMeta';
import { formatDate } from '@/utils/format';
import { PatientRowProps } from './types';

/** One patient in the patients list. */
export default function PatientRow({
  patient,
  showLastAppointment = false,
  onPress,
}: PatientRowProps) {
  const { lastAppointment } = patient;
  const meta = showLastAppointment
    ? lastAppointment
      ? `${t('LAST_VISIT')}: ${formatDate(lastAppointment.date)}`
      : t('NO_VISITS_YET')
    : `${patient.appointmentsCount} ${t('APPOINTMENTS_COUNT_SUFFIX')}`;

  return (
    <ListRow
      isCard
      leading={<Avatar name={patient.fullName} />}
      title={patient.fullName}
      subtitle={patient.phone ?? patient.email ?? undefined}
      meta={meta}
      trailing={
        showLastAppointment && lastAppointment ? (
          <Badge
            label={APPOINTMENT_STATUS_META[lastAppointment.status].label}
            tone={APPOINTMENT_STATUS_META[lastAppointment.status].tone}
          />
        ) : undefined
      }
      onPress={onPress}
    />
  );
}
