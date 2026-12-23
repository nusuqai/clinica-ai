import { IconProps } from '@/components/shared/ui/Icon/types';
import * as React from 'react';
import Svg, { Rect } from 'react-native-svg';

/** Lucide "pause" (ISC license). */
const PauseIcon = ({ size = 24, color = '#0F1222' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="14"
      y="3"
      width="5"
      height="18"
      rx="1"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Rect
      x="5"
      y="3"
      width="5"
      height="18"
      rx="1"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export default PauseIcon;
