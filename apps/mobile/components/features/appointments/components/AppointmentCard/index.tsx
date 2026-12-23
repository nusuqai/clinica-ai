import { View } from 'react-native';
import { t } from 'i18next';
import { Badge, Icon, IconButton, PressableScale, Text } from '@/components/shared/ui';
import { APPOINTMENT_STATUS_META } from '@/constants/StatusMeta';
import { formatDayDate } from '@/utils/format';
import { getAppointmentTimeLabel } from '../../constants';
import { AppointmentCardProps } from './types';
import styles from './styles';

/** One appointment in the admin board, the doctor tab and the patient file. */
export default function AppointmentCard({
  appointment,
  showDoctor = false,
  showPatientNotes = false,
  onPress,
  onActions,
}: AppointmentCardProps) {
  const { patient, doctor, status } = appointment;
  const meta = APPOINTMENT_STATUS_META[status];
  const timeLabel = getAppointmentTimeLabel(appointment);
  const doctorLine = doctor.specialtyName
    ? `${doctor.fullName} · ${doctor.specialtyName}`
    : doctor.fullName;

  return (
    <PressableScale
      style={styles.card}
      onPress={onPress}
      onLongPress={onActions}
      hasHaptics={false}
      pressedScale={0.985}
      accessibilityRole="button"
      accessibilityLabel={`${patient.fullName}, ${t(meta.label)}`}
    >
      <View style={styles.header}>
        <Text variant="lg" numberOfLines={1} autoTranslate={false} style={styles.name}>
          {patient.fullName}
        </Text>
        <Badge label={meta.label} tone={meta.tone} />
        {!!onActions && (
          <IconButton
            icon="ellipsisVertical"
            onPress={onActions}
            accessibilityLabel="MORE_ACTIONS"
          />
        )}
      </View>

      {showDoctor && (
        <View style={styles.line}>
          <Icon name="stethoscope" size={14} color="caption" />
          <Text
            variant="sm"
            color="body"
            numberOfLines={1}
            autoTranslate={false}
            style={styles.lineText}
          >
            {doctorLine}
          </Text>
        </View>
      )}

      <View style={styles.meta}>
        {!!appointment.bookingDate && (
          <View style={styles.metaItem}>
            <Icon name="calendarDays" size={14} color="caption" />
            <Text variant="sm" color="body" autoTranslate={false}>
              {formatDayDate(appointment.bookingDate)}
            </Text>
          </View>
        )}
        {!!timeLabel && (
          <View style={styles.metaItem}>
            <Icon
              name={appointment.orderNumber ? 'listOrdered' : 'clock'}
              size={14}
              color="caption"
            />
            <Text variant="sm" color="body" autoTranslate={false}>
              {timeLabel}
            </Text>
          </View>
        )}
        {!!appointment.branch && (
          <View style={styles.metaItem}>
            <Icon name="building2" size={14} color="caption" />
            <Text variant="sm" color="caption" numberOfLines={1} autoTranslate={false}>
              {appointment.branch.name}
            </Text>
          </View>
        )}
      </View>

      {showPatientNotes && !!appointment.patientNotes && (
        <View style={styles.line}>
          <Icon name="stickyNote" size={14} color="caption" />
          <Text
            variant="sm"
            color="caption"
            numberOfLines={2}
            autoTranslate={false}
            style={styles.lineText}
          >
            {appointment.patientNotes}
          </Text>
        </View>
      )}

      {status === 'CANCELLED' && !!appointment.cancellationReason && (
        <View style={styles.reason}>
          <Icon name="circleAlert" size={14} color="danger" />
          <Text
            variant="sm"
            color="danger"
            numberOfLines={2}
            autoTranslate={false}
            style={styles.lineText}
          >
            {appointment.cancellationReason}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}
