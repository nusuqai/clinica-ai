import { useMemo, useState } from 'react';
import { View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { QueueBooking } from '@/apis/services/doctors/types';
import {
  useAdvanceQueueMutation,
  useCheckInQueueBookingMutation,
  useGetDoctorQueueQuery,
  useRecallQueueBookingMutation,
  useSkipQueueBookingMutation,
  useStartQueueMutation,
  useUpdateQueueSettingsMutation,
} from '@/apis/services/doctors';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Icon,
  ListSkeleton,
  QueryState,
  SwitchRow,
  Text,
} from '@/components/shared/ui';
import { formatDate } from '@/utils/format';
import useScheduleDays from '../../hooks/useScheduleDays';
import DayStrip from '../DayStrip';
import QueueBookingRow from '../QueueBookingRow';
import { QueuePanelProps } from './types';
import styles from './styles';

type QueueAction = 'start' | 'next' | 'finish' | 'booking';

const DONE_STATUSES = ['COMPLETED', 'CANCELLED', 'NO_SHOW'];

/**
 * Front-desk queue for ORDER_BASED / ARRIVAL_BASED days: who is being served,
 * who is next, and big one-handed controls to move the line.
 */
export default function QueuePanel({ doctorId, canManage }: QueuePanelProps) {
  const router = useRouter();
  const strip = useScheduleDays(doctorId);
  const args = { doctorId, date: strip.selectedDate };
  const queueQuery = useGetDoctorQueueQuery(args);
  const [startQueue] = useStartQueueMutation();
  const [advanceQueue] = useAdvanceQueueMutation();
  const [skipBooking] = useSkipQueueBookingMutation();
  const [recallBooking] = useRecallQueueBookingMutation();
  const [checkInBooking] = useCheckInQueueBookingMutation();
  const [updateSettings] = useUpdateQueueSettingsMutation();
  const [pending, setPending] = useState<QueueAction | null>(null);

  const queue = queueQuery.currentData;
  const isArrivalBased = queue?.mode === 'ARRIVAL_BASED';
  const numberOf = (booking: QueueBooking) =>
    isArrivalBased ? booking.arrivalOrder : (booking.orderNumber ?? booking.arrivalOrder);

  const bookings = useMemo(() => {
    const list = [...(queue?.bookings ?? [])];
    const key = (booking: QueueBooking) =>
      (isArrivalBased ? booking.arrivalOrder : booking.orderNumber) ?? Number.MAX_SAFE_INTEGER;
    return list.sort((a, b) => key(a) - key(b));
  }, [queue, isArrivalBased]);

  const current = queue?.currentOrder
    ? bookings.find((booking) => numberOf(booking) === queue.currentOrder)
    : undefined;
  const next = bookings.find((booking) => {
    const number = numberOf(booking);
    return (
      number !== null &&
      (queue?.currentOrder === null || number > (queue?.currentOrder ?? 0)) &&
      !booking.skippedAt &&
      !DONE_STATUSES.includes(booking.status)
    );
  });
  const arrivedCount = bookings.filter((booking) => !!booking.arrivedAt).length;
  const hasStarted = queue?.currentOrder !== null && queue?.currentOrder !== undefined;

  /** Runs one queue mutation with a pending flag and a haptic tick on success. */
  const run = async (action: QueueAction, mutate: () => Promise<unknown>) => {
    setPending(action);
    try {
      await mutate();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // The error toast is shown by the API error middleware.
    } finally {
      setPending(null);
    }
  };

  const renderQueue = () => {
    if (!queue) {
      return (
        <EmptyState
          icon="listOrdered"
          title="SCHEDULE_NO_QUEUE"
          description="SCHEDULE_NO_QUEUE_DESCRIPTION"
          isCompact
        />
      );
    }

    return (
      <View style={styles.container}>
        <View style={styles.boards} accessibilityLiveRegion="polite">
          <View style={styles.nowBoard}>
            <Text variant="sm" color="onAction">
              SCHEDULE_NOW_SERVING
            </Text>
            <Text variant="H0" color="onAction" autoTranslate={false}>
              {hasStarted ? String(queue.currentOrder) : '—'}
            </Text>
            <Text variant="sm" color="onAction" autoTranslate={false} numberOfLines={1}>
              {current?.patientName ??
                t(hasStarted ? 'SCHEDULE_NO_PATIENT' : 'SCHEDULE_NOT_STARTED')}
            </Text>
          </View>
          <View style={styles.nextBoard}>
            <Text variant="sm" color="caption">
              SCHEDULE_NEXT
            </Text>
            <Text variant="H1" autoTranslate={false}>
              {next ? String(numberOf(next)) : '—'}
            </Text>
            <Text variant="sm" color="body" autoTranslate={false} numberOfLines={1}>
              {next?.patientName ?? t('SCHEDULE_NO_ONE_WAITING')}
            </Text>
          </View>
        </View>

        <View style={styles.stats}>
          <Badge
            label={`${t('SCHEDULE_BOOKINGS')}: ${bookings.length}${
              queue.dailyCap ? ` / ${queue.dailyCap}` : ''
            }`}
            autoTranslate={false}
            tone="neutral"
            size="md"
          />
          <Badge
            label={`${t('SCHEDULE_ARRIVED')}: ${arrivedCount}`}
            autoTranslate={false}
            tone="success"
            size="md"
          />
        </View>

        {canManage && (
          <View style={styles.controls}>
            {hasStarted ? (
              <>
                <Button
                  title="SCHEDULE_FINISH_AND_CALL_NEXT"
                  size="lg"
                  isFullWidth
                  isLoading={pending === 'finish'}
                  disabled={!!pending && pending !== 'finish'}
                  prefix={<Icon name="checkCheck" size={20} color="onAction" />}
                  onPress={() =>
                    run('finish', () => advanceQueue({ ...args, completeCurrent: true }).unwrap())
                  }
                />
                <Button
                  title="SCHEDULE_NEXT_PATIENT"
                  size="lg"
                  variant="outlined"
                  isFullWidth
                  isLoading={pending === 'next'}
                  disabled={!next || (!!pending && pending !== 'next')}
                  prefix={<Icon name="userCheck" size={20} color="action" />}
                  onPress={() =>
                    run('next', () => advanceQueue({ ...args, completeCurrent: false }).unwrap())
                  }
                />
              </>
            ) : (
              <Button
                title="SCHEDULE_START_SESSION"
                size="lg"
                isFullWidth
                isLoading={pending === 'start'}
                disabled={!bookings.length}
                prefix={<Icon name="play" size={20} color="onAction" />}
                onPress={() => run('start', () => startQueue(args).unwrap())}
              />
            )}
          </View>
        )}

        {canManage && (
          <View style={styles.settings}>
            <SwitchRow
              label="SCHEDULE_TRACK_CURRENT_ORDER"
              description="SCHEDULE_TRACK_CURRENT_ORDER_HINT"
              value={queue.trackCurrentOrder}
              onValueChange={(trackCurrentOrder) =>
                run('booking', () => updateSettings({ ...args, trackCurrentOrder }).unwrap())
              }
            />
          </View>
        )}

        <Text variant="H4">SCHEDULE_QUEUE_LIST</Text>
        {bookings.length ? (
          <View style={styles.list}>
            {bookings.map((booking) => (
              <QueueBookingRow
                key={booking.appointmentId}
                booking={booking}
                queueNumber={numberOf(booking)}
                isCurrent={booking === current}
                canManage={canManage}
                isBusy={!!pending}
                onPress={() =>
                  router.push({
                    pathname: '/appointments/[id]',
                    params: { id: booking.appointmentId },
                  })
                }
                onCheckIn={() =>
                  run('booking', () =>
                    checkInBooking({ ...args, appointmentId: booking.appointmentId }).unwrap()
                  )
                }
                onSkip={() =>
                  run('booking', () =>
                    skipBooking({ ...args, appointmentId: booking.appointmentId }).unwrap()
                  )
                }
                onRecall={() =>
                  run('booking', () =>
                    recallBooking({ ...args, appointmentId: booking.appointmentId }).unwrap()
                  )
                }
              />
            ))}
          </View>
        ) : (
          <EmptyState icon="users" title="SCHEDULE_NO_DAY_BOOKINGS" isCompact />
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {strip.isError ? (
        <ErrorState onRetry={strip.refetch} isCompact />
      ) : (
        <DayStrip
          days={strip.days}
          selectedDate={strip.selectedDate}
          onSelect={strip.setSelectedDate}
          isLoading={strip.isLoading}
        />
      )}
      <Text variant="H4" autoTranslate={false}>
        {formatDate(strip.selectedDate, 'dddd D MMMM')}
      </Text>
      <QueryState
        isLoading={queue === undefined && queueQuery.isFetching}
        isError={queueQuery.isError}
        onRetry={queueQuery.refetch}
        isCompact
        loading={<ListSkeleton rows={3} variant="card" hasAvatar={false} />}
      >
        {renderQueue()}
      </QueryState>
    </View>
  );
}
