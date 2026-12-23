import { BranchHour } from '@/apis/@types/branches';

export interface HoursEditorProps {
  /** Only the days that are set; a missing day is "not set". */
  value: BranchHour[];
  onChange: (hours: BranchHour[]) => void;
  error?: string;
}
