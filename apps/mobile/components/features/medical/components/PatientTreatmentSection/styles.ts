import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const DOT = Spacing.x3;

const styles = StyleSheet.create({
  pending: {
    gap: Spacing.x2,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  pendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    minHeight: Spacing.x11,
  },
  pendingText: {
    flex: 1,
  },
  timeline: {
    paddingTop: Spacing.x1,
  },
  entry: {
    flexDirection: 'row',
    gap: Spacing.x3,
  },
  rail: {
    alignItems: 'center',
    width: DOT,
  },
  dot: {
    width: DOT,
    height: DOT,
    marginTop: Spacing.x1,
    borderRadius: DOT / 2,
    borderWidth: 2,
    borderColor: COLORS[theme].Surface.accent,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  railLine: {
    flex: 1,
    width: 2,
    marginTop: Spacing.x1,
    backgroundColor: COLORS[theme].border.primary,
  },
  entryBody: {
    flex: 1,
    paddingBottom: Spacing.x5,
  },
});

export default styles;
