import { AiDailyUsage } from '@/apis/@types/ai';

export interface DailyUsageChartProps {
  /** Oldest first. */
  days: AiDailyUsage[];
}
