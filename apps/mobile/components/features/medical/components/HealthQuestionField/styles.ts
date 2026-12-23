import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x2,
  },
  followUp: {
    paddingStart: Spacing.x3,
    borderStartWidth: 2,
    borderStartColor: COLORS[theme].Surface.accent,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  label: {
    flexShrink: 1,
  },
  multiline: {
    minHeight: Spacing.x14 * 1.6,
    textAlignVertical: 'top',
  },
});

export default styles;
