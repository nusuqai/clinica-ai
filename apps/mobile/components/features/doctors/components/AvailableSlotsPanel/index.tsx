import { Fragment, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { Slot } from '@/apis/services/doctors/types';
import {
  useGetScheduleDayQuery,
  useSetBookingTimeMutation,
  useSetSlotBlockedMutation,
} from '@/apis/services/doctors';
import {
  Badge,
  ChipGroup,
  ChipOption,
  EmptyState,
  ErrorState,
  ListSkeleton,
  QueryState,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { formatDate } from '@/utils/format';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { MODE_META } from '../../constants';
import useScheduleDays from '../../hooks/useScheduleDays';
import DayBookingRow from '../DayBookingRow';
import DayStrip from '../DayStrip';
import SlotChip from '../SlotChip';
import { AvailableSlotsPanelProps } from './types';
import styles from './styles';

type SlotFilter = 'ALL' | 'AVAILABLE' | 'BLOCKED' | 'BOOKED';

const matches = (slot: Slot, filter: SlotFilter) => {
  if (filter === 'BOOKED') return !!slot.appointment;
  if (filter === 'BLOCKED') return slot.isBlocked && !slot.appointment;
  if (filter === 'AVAILABLE') return !slot.isBlocked && !slot.appointment;
  return true;
};

/** "Available appointments": 30-day strip, then the selected day's slots or bookings. */
export default function AvailableSlotsPanel({ doctorId, canManage }: AvailableSlotsPanelProps) {
  const router = useRouter();
  const strip = useScheduleDays(doctorId);
  const dayQuery = useGetScheduleDayQuery({ doctorId, date: strip.selectedDate });
  const [setSlotBlocked, { isLoading: isTogglingSlot }] = useSetSlotBlockedMutation();
  const [setBookingTime] = useSetBookingTimeMutation();
  const [filter, setFilter] = useState<SlotFilter>('ALL');

  // `currentData` is cleared while another day loads, so stale slots never show.
  const day = dayQuery.currentData;
  const slots = useMemo(() => day?.slots ?? [], [day]);
  const filterOptions = useMemo<ChipOption<SlotFilter>[]>(
    () =>
      (['ALL', 'AVAILABLE', 'BLOCKED', 'BOOKED'] as SlotFilter[]).map((value) => ({
        value,
        label: value === 'ALL' ? 'ALL' : `SCHEDULE_${value}`,
        count: slots.filter((slot) => matches(slot, value)).length,
      })),
    [slots]
  );
  const visibleSlots = slots.filter((slot) => matches(slot, filter));

  const toggleSlot = async (slot: Slot) => {
    if (!canManage) return;
    try {
      await setSlotBlocked({ slotId: slot.id, isBlocked: !slot.isBlocked }).unwrap();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const setTime = async (appointmentId: string, startTime: string) => {
    try {
      await setBookingTime({ appointmentId, startTime }).unwrap();
      showSuccessMsg({ msg: t('SCHEDULE_TIME_SAVED') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const openAppointment = (id: string) =>
    router.push({ pathname: '/appointments/[id]', params: { id } });

  const renderDay = () => {
    if (!day?.mode) {
      return <EmptyState icon="calendarX" title="SCHEDULE_DAY_OFF" isCompact />;
    }

    if (day.mode === 'SLOT_BASED') {
      return (
        <Fragment>
          <ChipGroup options={filterOptions} value={filter} onChange={setFilter} />
          {visibleSlots.length ? (
            <View style={styles.grid}>
              {visibleSlots.map((slot) => (
                <SlotChip
                  key={slot.id}
                  slot={slot}
                  disabled={!canManage || isTogglingSlot}
                  onPress={() => toggleSlot(slot)}
                />
              ))}
            </View>
          ) : (
            <EmptyState
              icon="clock"
              title={slots.length ? 'SCHEDULE_NO_MATCHING_SLOTS' : 'SCHEDULE_NO_SLOTS'}
              description={slots.length ? undefined : 'SCHEDULE_NO_SLOTS_DESCRIPTION'}
              isCompact
            />
          )}
        </Fragment>
      );
    }

    // Queue and day-only days list their bookings.
    return day.bookings.length ? (
      <SectionCard title="SCHEDULE_DAY_BOOKINGS">
        {day.bookings.map((booking, index) => (
          <Fragment key={booking.appointmentId}>
            {index > 0 && <View style={styles.divider} />}
            <DayBookingRow
              booking={booking}
              onPress={() => openAppointment(booking.appointmentId)}
              onSetTime={
                day.mode === 'DAY_ONLY' && canManage
                  ? (time) => setTime(booking.appointmentId, time)
                  : undefined
              }
            />
          </Fragment>
        ))}
      </SectionCard>
    ) : (
      <EmptyState icon="users" title="SCHEDULE_NO_DAY_BOOKINGS" isCompact />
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
          onSelect={(date) => {
            strip.setSelectedDate(date);
            setFilter('ALL');
          }}
          isLoading={strip.isLoading}
        />
      )}

      <View style={styles.dayHeader}>
        <Text variant="H4" autoTranslate={false}>
          {formatDate(strip.selectedDate, 'dddd D MMMM')}
        </Text>
        {!!day?.mode && <Badge label={MODE_META[day.mode].label} tone={MODE_META[day.mode].tone} />}
      </View>

      <QueryState
        isLoading={!day && dayQuery.isFetching}
        isError={dayQuery.isError}
        onRetry={dayQuery.refetch}
        isCompact
        loading={<ListSkeleton rows={3} variant="row" hasAvatar={false} />}
      >
        {renderDay()}
      </QueryState>
    </View>
  );
}
