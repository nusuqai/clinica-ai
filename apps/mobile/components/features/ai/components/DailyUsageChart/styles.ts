import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import { moderateScale } from '@/constants/Metrics';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

export const CHART_HEIGHT = moderateScale(120);

const styles = StyleSheet.create({
  scroll: {
    gap: Spacing.x2,
    paddingVertical: Spacing.x1,
  },
  column: {
    width: Spacing.x8,
    alignItems: 'center',
    gap: Spacing.x1,
  },
  plot: {
    height: CHART_HEIGHT,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    borderRadius: Radius.xs,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  bar: {
    width: '70%',
    borderTopStartRadius: Radius.xs,
    borderTopEndRadius: Radius.xs,
    backgroundColor: COLORS[theme].icon.action,
  },
  barPeak: {
    backgroundColor: COLORS[theme].Surface.accent,
  },
});

export default styles;
