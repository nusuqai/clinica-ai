import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  row: {
    gap: Spacing.x2,
    paddingVertical: Spacing.x1,
  },
  day: {
    width: Spacing.x14 + Spacing.x2,
    paddingVertical: Spacing.x2,
    gap: 2,
    alignItems: 'center',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  dayOff: {
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  daySelected: {
    borderColor: COLORS[theme].border.action,
    backgroundColor: COLORS[theme].Surface.action,
  },
  counts: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
    minHeight: Spacing.x4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
  },
  dotAvailable: {
    backgroundColor: COLORS[theme].Surface.success,
  },
  dotBooked: {
    backgroundColor: COLORS[theme].Surface.info,
  },
  dotBlocked: {
    backgroundColor: COLORS[theme].Surface.danger,
  },
});

export default styles;
