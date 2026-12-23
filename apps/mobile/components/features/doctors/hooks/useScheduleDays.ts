import { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { ID } from '@/apis/@types/common';
import { ScheduleDaySummary } from '@/apis/services/doctors/types';
import { useGetScheduleDaysQuery } from '@/apis/services/doctors';
import { SCHEDULE_DAYS_AHEAD } from '../constants';

export interface ScheduleStripDay {
  /** "YYYY-MM-DD". */
  date: string;
  summary: ScheduleDaySummary | undefined;
}

const DATE_FORMAT = 'YYYY-MM-DD';

/**
 * The next 30 days for the availability strip, merged with the backend's
 * per-day counts, plus the selected day.
 */
export default function useScheduleDays(doctorId: ID) {
  const range = useMemo(() => {
    const today = dayjs();
    return {
      from: today.format(DATE_FORMAT),
      to: today.add(SCHEDULE_DAYS_AHEAD - 1, 'day').format(DATE_FORMAT),
      dates: Array.from({ length: SCHEDULE_DAYS_AHEAD }, (_, index) =>
        today.add(index, 'day').format(DATE_FORMAT)
      ),
    };
  }, []);

  const [selectedDate, setSelectedDate] = useState(range.from);
  const query = useGetScheduleDaysQuery({ doctorId, from: range.from, to: range.to });

  const days = useMemo<ScheduleStripDay[]>(() => {
    const byDate = new Map(
      (query.data ?? []).map((summary) => [dayjs(summary.date).format(DATE_FORMAT), summary])
    );
    return range.dates.map((date) => ({ date, summary: byDate.get(date) }));
  }, [query.data, range.dates]);

  return {
    days,
    selectedDate,
    setSelectedDate,
    selectedSummary: days.find((day) => day.date === selectedDate)?.summary,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
