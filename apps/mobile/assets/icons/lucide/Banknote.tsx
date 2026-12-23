import { IconProps } from '@/components/shared/ui/Icon/types';
import * as React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

/** Lucide "banknote" (ISC license). */
const BanknoteIcon = ({ size = 24, color = '#0F1222' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      width="20"
      height="12"
      x="2"
      y="6"
      rx="2"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle
      cx="12"
      cy="12"
      r="2"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M6 12h.01M18 12h.01"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export default BanknoteIcon;
