import { View } from 'react-native';
import { InfoRow, Icon, Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { formatDate, formatDuration, formatTime, formatTimeRange } from '@/utils/format';
import { isOpenStatus } from '../../constants';
import DayTimeEditor from '../DayTimeEditor';
import { AppointmentInfoSectionProps } from './types';
import styles from './styles';

interface QueueCellProps {
  label: string;
  value: string;
  isPrimary?: boolean;
}

function QueueCell({ label, value, isPrimary }: QueueCellProps) {
  return (
    <View style={[styles.queueCell, isPrimary && styles.queueCellPrimary]}>
      <Text variant="H3" autoTranslate={false} color={isPrimary ? 'primary' : 'heading'}>
        {value}
      </Text>
      <Text variant="xsm" color="caption" isCentered>
        {label}
      </Text>
    </View>
  );
}

/** "Appointment details": doctor, branch, day and the time in the day's booking mode. */
export default function AppointmentInfoSection({ appointment }: AppointmentInfoSectionProps) {
  const { mode, doctor, branch, slot, queue } = appointment;
  const isQueue = mode === 'ORDER_BASED' || mode === 'ARRIVAL_BASED';
  const isWaitingForArrival = mode === 'ARRIVAL_BASED' && !appointment.arrivedAt;
  const canEditDay = mode === 'DAY_ONLY' && isOpenStatus(appointment.status);

  return (
    <SectionCard title="APPT_INFO_SECTION">
      <View style={styles.rows}>
        <InfoRow
          icon="stethoscope"
          label="DOCTOR"
          value={
            doctor.specialtyName ? `${doctor.fullName} · ${doctor.specialtyName}` : doctor.fullName
          }
        />
        {!!branch && (
          <InfoRow icon="building2" label="BRANCH" isStacked={!!branch.address}>
            <View style={styles.stackedValue}>
              <Text variant="md" autoTranslate={false}>
                {branch.name}
              </Text>
              {!!branch.address && (
                <Text variant="sm" color="caption" autoTranslate={false}>
                  {branch.address}
                </Text>
              )}
            </View>
          </InfoRow>
        )}
        <InfoRow
          icon="calendarDays"
          label="DATE"
          value={formatDate(appointment.bookingDate, 'dddd D MMMM YYYY')}
        />
        {mode === 'SLOT_BASED' && !!slot && (
          <InfoRow
            icon="clock"
            label="TIME"
            value={formatTimeRange(slot.startTime, slot.endTime)}
          />
        )}
        {mode === 'DAY_ONLY' && !canEditDay && (
          <InfoRow
            icon="clock"
            label="TIME"
            value={appointment.scheduledTime ? formatTime(appointment.scheduledTime) : undefined}
          />
        )}
        {!!appointment.estimatedDurationMin && (
          <InfoRow
            icon="timer"
            label="APPT_ESTIMATED_DURATION"
            value={formatDuration(appointment.estimatedDurationMin)}
          />
        )}
      </View>

      {isQueue && !isWaitingForArrival && !!appointment.orderNumber && (
        <View style={styles.queue}>
          <QueueCell label="APPT_YOUR_NUMBER" value={String(appointment.orderNumber)} isPrimary />
          <QueueCell
            label="APPT_NOW_SERVING"
            value={queue?.currentOrder ? String(queue.currentOrder) : '—'}
          />
          <QueueCell
            label="APPT_ESTIMATED_WAIT"
            value={queue?.estimatedWaitMin ? formatDuration(queue.estimatedWaitMin) : '—'}
          />
        </View>
      )}
      {isQueue && !!queue?.expectedTime && !isWaitingForArrival && (
        <InfoRow
          icon="alarmClock"
          label="APPT_EXPECTED_TIME"
          value={formatTime(queue.expectedTime)}
        />
      )}
      {isWaitingForArrival && (
        <View style={styles.hint}>
          <Icon name="info" size={16} color="info" />
          <Text variant="sm" color="info" style={styles.hintText}>
            APPT_ARRIVAL_HINT
          </Text>
        </View>
      )}

      {canEditDay && (
        <DayTimeEditor appointmentId={appointment.id} scheduledTime={appointment.scheduledTime} />
      )}
    </SectionCard>
  );
}
