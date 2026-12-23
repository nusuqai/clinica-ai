import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x4,
  },
  group: {
    gap: Spacing.x2,
  },
  days: {
    gap: Spacing.x2,
    paddingVertical: Spacing.x1,
  },
  day: {
    width: Spacing.x14 + Spacing.x2,
    alignItems: 'center',
    gap: 2,
    paddingVertical: Spacing.x3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: COLORS[theme].border.primary,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  daySelected: {
    borderColor: COLORS[theme].border.action,
    backgroundColor: COLORS[theme].Surface.action,
  },
  dayFull: {
    opacity: 0.45,
  },
  slots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  slot: {
    minHeight: Spacing.x11,
    minWidth: Spacing.x14 * 1.6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.x3,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: COLORS[theme].border.primary,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  slotSelected: {
    borderColor: COLORS[theme].border.action,
    backgroundColor: COLORS[theme].Surface.action,
  },
  slotTaken: {
    backgroundColor: COLORS[theme].Surface.subtle,
    borderColor: COLORS[theme].border.subtle,
  },
  info: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x3,
    padding: Spacing.x4,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.infoSoft,
  },
  warning: {
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  infoBody: {
    flex: 1,
    gap: Spacing.x1,
  },
  multiline: {
    minHeight: Spacing.x14 * 1.6,
    textAlignVertical: 'top',
  },
});

export default styles;
