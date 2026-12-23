import { AiDailyUsage } from '@/apis/services/ai/types';

export interface DailyUsageChartProps {
  /** Oldest first. */
  days: AiDailyUsage[];
}
