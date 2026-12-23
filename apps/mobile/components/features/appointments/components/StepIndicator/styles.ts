import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: Spacing.x2,
  },
  step: {
    flex: 1,
    gap: Spacing.x1,
  },
  bar: {
    height: Spacing.x1,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  barDone: {
    backgroundColor: COLORS[theme].Surface.accent,
  },
  barCurrent: {
    backgroundColor: COLORS[theme].Surface.action,
  },
});

export default styles;
