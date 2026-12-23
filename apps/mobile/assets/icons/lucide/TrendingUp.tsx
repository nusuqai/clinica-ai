import { IconProps } from '@/components/shared/ui/Icon/types';
import * as React from 'react';
import Svg, { Path } from 'react-native-svg';

/** Lucide "trending-up" (ISC license). */
const TrendingUpIcon = ({ size = 24, color = '#0F1222' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M16 7h6v6"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="m22 7-8.5 8.5-5-5L2 17"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export default TrendingUpIcon;
