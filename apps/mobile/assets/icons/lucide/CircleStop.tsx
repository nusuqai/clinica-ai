import { IconProps } from '@/components/shared/ui/Icon/types';
import * as React from 'react';
import Svg, { Circle, Rect } from 'react-native-svg';

/** Lucide "circle-stop" (ISC license). */
const CircleStopIcon = ({ size = 24, color = '#0F1222' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle
      cx="12"
      cy="12"
      r="10"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Rect
      x="9"
      y="9"
      width="6"
      height="6"
      rx="1"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export default CircleStopIcon;
