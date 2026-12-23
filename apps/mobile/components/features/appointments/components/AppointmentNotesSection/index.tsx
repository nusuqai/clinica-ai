import { View } from 'react-native';
import { Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { formatDateTime } from '@/utils/format';
import { AppointmentNotesSectionProps } from './types';
import styles from './styles';

/** Patient notes (from booking), doctor notes (editable) and the cancellation reason. */
export default function AppointmentNotesSection({
  appointment,
  onEditDoctorNotes,
}: AppointmentNotesSectionProps) {
  const { patientNotes, doctorNotes, cancellationReason, status } = appointment;

  return (
    <SectionCard
      title="NOTES"
      action={{
        title: doctorNotes ? 'APPT_EDIT_DOCTOR_NOTES' : 'APPT_ADD_DOCTOR_NOTES',
        icon: 'pencil',
        onPress: onEditDoctorNotes,
      }}
    >
      {status === 'CANCELLED' && (
        <View style={styles.reason}>
          <Text variant="sm" fontFamily="font700" color="danger">
            APPT_CANCELLATION_REASON
          </Text>
          <Text variant="md" color="danger" autoTranslate={false}>
            {cancellationReason || '—'}
          </Text>
          {!!appointment.cancelledAt && (
            <Text variant="xsm" color="danger" autoTranslate={false}>
              {formatDateTime(appointment.cancelledAt)}
            </Text>
          )}
        </View>
      )}
      <View style={styles.block}>
        <Text variant="sm" color="caption">
          APPT_PATIENT_NOTES
        </Text>
        <Text
          variant="md"
          color={patientNotes ? 'heading' : 'caption'}
          autoTranslate={!patientNotes}
        >
          {patientNotes || 'APPT_NO_NOTES'}
        </Text>
      </View>
      <View style={styles.divider} />
      <View style={styles.block}>
        <Text variant="sm" color="caption">
          APPT_DOCTOR_NOTES
        </Text>
        <Text variant="md" color={doctorNotes ? 'heading' : 'caption'} autoTranslate={!doctorNotes}>
          {doctorNotes || 'APPT_NO_NOTES'}
        </Text>
      </View>
    </SectionCard>
  );
}
