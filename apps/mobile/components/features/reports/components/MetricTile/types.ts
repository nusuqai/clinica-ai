import { textColorType } from '@/@types/mainTypes';

export interface MetricTileProps {
  /** Translation key. */
  label: string;
  /** Already formatted value. */
  value: string;
  /** Small plain-text line under the value (e.g. "34 visits"). */
  caption?: string;
  valueColor?: textColorType;
  /** Takes the full row instead of half of it. */
  isWide?: boolean;
}
