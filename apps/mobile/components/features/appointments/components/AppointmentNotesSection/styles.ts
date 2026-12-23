import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  block: {
    gap: Spacing.x1,
  },
  reason: {
    gap: Spacing.x1,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.dangerSoft,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
});

export default styles;
