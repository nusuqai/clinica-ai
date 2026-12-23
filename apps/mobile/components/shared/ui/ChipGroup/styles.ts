import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  row: {
    gap: Spacing.x2,
    paddingHorizontal: Spacing.x4,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
    paddingHorizontal: Spacing.x3,
    height: Spacing.x9,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: COLORS[theme].border.primary,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  chipActive: {
    borderColor: COLORS[theme].Surface.action,
    backgroundColor: COLORS[theme].Surface.action,
  },
  count: {
    minWidth: Spacing.x5,
    paddingHorizontal: Spacing.x1,
    borderRadius: Radius.pill,
    alignItems: 'center',
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  countActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
});

export default styles;
