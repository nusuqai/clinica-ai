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
  },
  text: {
    flex: 1,
    gap: 2,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
    paddingHorizontal: Spacing.x1,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  value: {
    minWidth: Spacing.x10,
    alignItems: 'center',
  },
});

export default styles;
