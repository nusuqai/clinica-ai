import { BadgeTone } from '@/components/shared/ui';

export interface BarRowProps {
  /** Translation key unless `autoTranslate` is false (API names). */
  label: string;
  autoTranslate?: boolean;
  value: number;
  /** The value that fills the whole track. */
  max: number;
  /** Text shown at the end of the row. Defaults to the formatted value. */
  valueText?: string;
  /** Small plain-text line under the label (e.g. "12 completed"). */
  caption?: string;
  tone?: BadgeTone;
}
