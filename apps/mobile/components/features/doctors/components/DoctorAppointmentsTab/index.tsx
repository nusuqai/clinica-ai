import { Fragment, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { APPOINTMENT_STATUSES, AppointmentStatus } from '@/apis/@types/common';
import { useGetDoctorAppointmentsInfiniteQuery } from '@/apis/services/doctors';
import {
  Badge,
  Button,
  ChipGroup,
  ChipOption,
  DateField,
  EmptyState,
  ListRow,
  ListSkeleton,
  QueryState,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { APPOINTMENT_STATUS_META } from '@/constants/StatusMeta';
import useInfiniteList from '@/hooks/useInfiniteList';
import { formatDayDate, formatTimeRange } from '@/utils/format';
import { DoctorAppointmentsTabProps } from './types';
import styles from './styles';

type StatusFilter = AppointmentStatus | 'ALL';

/** "Appointments" tab of a doctor: status + date filters, tap opens the appointment. */
export default function DoctorAppointmentsTab({ doctorId }: DoctorAppointmentsTabProps) {
  const router = useRouter();
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [date, setDate] = useState<string | null>(null);
  const list = useInfiniteList(
    useGetDoctorAppointmentsInfiniteQuery({
      doctorId,
      status: status === 'ALL' ? undefined : status,
      date: date ?? undefined,
    })
  );

  const statusOptions = useMemo<ChipOption<StatusFilter>[]>(
    () => [
      { value: 'ALL', label: 'ALL' },
      ...APPOINTMENT_STATUSES.map((value) => ({
        value,
        label: APPOINTMENT_STATUS_META[value].label,
      })),
    ],
    []
  );

  const isFiltered = status !== 'ALL' || !!date;

  return (
    <View style={styles.container}>
      <ChipGroup options={statusOptions} value={status} onChange={setStatus} />
      <DateField value={date} onChange={setDate} label="DATE" isClearable isOptional />

      <QueryState
        isLoading={list.isLoading}
        isError={list.isError}
        onRetry={list.refresh}
        isEmpty={!list.items.length}
        loading={<ListSkeleton rows={4} variant="card" hasAvatar={false} />}
        empty={
          <EmptyState
            icon="calendarDays"
            title={isFiltered ? 'DOCTORS_NO_MATCHING_APPOINTMENTS' : 'DOCTORS_NO_APPOINTMENTS'}
            isCompact
          />
        }
      >
        <SectionCard>
          {list.items.map((appointment, index) => {
            const meta = APPOINTMENT_STATUS_META[appointment.status];
            const time = appointment.startTime
              ? formatTimeRange(appointment.startTime, appointment.endTime)
              : t('SCHEDULE_TIME_NOT_SET');
            return (
              <Fragment key={appointment.id}>
                {index > 0 && <View style={styles.divider} />}
                <ListRow
                  title={appointment.patientName}
                  subtitle={`${formatDayDate(appointment.date)} · ${time}`}
                  meta={appointment.notes ?? undefined}
                  trailing={<Badge label={meta.label} tone={meta.tone} />}
                  onPress={() =>
                    router.push({ pathname: '/appointments/[id]', params: { id: appointment.id } })
                  }
                />
              </Fragment>
            );
          })}
        </SectionCard>
        {list.hasMore && (
          <Button
            title="DOCTORS_LOAD_MORE"
            variant="ghost"
            size="sm"
            isLoading={list.isLoadingMore}
            onPress={() => list.loadMore()}
          />
        )}
      </QueryState>
    </View>
  );
}
