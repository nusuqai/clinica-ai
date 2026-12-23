import { BranchHour } from '@/apis/services/branches/types';

export interface HoursEditorProps {
  /** Only the days that are set; a missing day is "not set". */
  value: BranchHour[];
  onChange: (hours: BranchHour[]) => void;
  error?: string;
}
