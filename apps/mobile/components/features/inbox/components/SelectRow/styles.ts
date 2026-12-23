import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
    paddingVertical: Spacing.x3,
    paddingHorizontal: Spacing.x3,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  selected: {
    borderColor: COLORS[theme].border.action,
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  radio: {
    width: Spacing.x5,
    height: Spacing.x5,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: COLORS[theme].border.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: {
    borderColor: COLORS[theme].border.action,
  },
  radioDot: {
    width: Spacing.x2,
    height: Spacing.x2,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].Surface.action,
  },
});

export default styles;
