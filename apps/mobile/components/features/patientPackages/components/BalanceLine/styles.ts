import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x1,
  },
  /** Colors handed to ProgressLine (it takes color strings, not styles). */
  track: {
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  fill: {
    backgroundColor: COLORS[theme].Surface.accent,
  },
  fillEmpty: {
    backgroundColor: COLORS[theme].Surface.warning,
  },
});

export default styles;
