import { IconProps } from '@/components/shared/ui/Icon/types';
import * as React from 'react';
import Svg, { Circle, Line } from 'react-native-svg';

/** Lucide "percent" (ISC license). */
const PercentIcon = ({ size = 24, color = '#0F1222' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Line
      x1="19"
      x2="5"
      y1="5"
      y2="19"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle
      cx="6.5"
      cy="6.5"
      r="2.5"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle
      cx="17.5"
      cy="17.5"
      r="2.5"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export default PercentIcon;
