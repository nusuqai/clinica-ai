import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  card: {
    gap: Spacing.x3,
    minHeight: Spacing.x14,
    paddingVertical: Spacing.x3,
    paddingHorizontal: Spacing.x4,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: COLORS[theme].border.primary,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  selected: {
    borderColor: COLORS[theme].border.action,
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  disabled: {
    opacity: 0.5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
  },
  body: {
    flex: 1,
    gap: 2,
  },
});

export default styles;
