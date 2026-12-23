import { ScheduleStripDay } from '../../hooks/useScheduleDays';

export interface DayStripProps {
  days: ScheduleStripDay[];
  /** "YYYY-MM-DD". */
  selectedDate: string;
  onSelect: (date: string) => void;
  isLoading?: boolean;
}
