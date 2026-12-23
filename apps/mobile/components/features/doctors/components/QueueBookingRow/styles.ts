import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x3,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  current: {
    borderColor: COLORS[theme].border.action,
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  skipped: {
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
  },
  number: {
    width: Spacing.x12,
    height: Spacing.x12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  numberCurrent: {
    backgroundColor: COLORS[theme].Surface.action,
  },
  text: {
    flex: 1,
    gap: Spacing.x1,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x1,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.x2,
  },
  action: {
    flex: 1,
  },
});

export default styles;
