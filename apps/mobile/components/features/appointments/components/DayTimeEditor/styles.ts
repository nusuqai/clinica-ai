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
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  move: {
    gap: Spacing.x3,
    paddingTop: Spacing.x3,
    borderTopWidth: 1,
    borderTopColor: COLORS[theme].border.primary,
  },
});

export default styles;
