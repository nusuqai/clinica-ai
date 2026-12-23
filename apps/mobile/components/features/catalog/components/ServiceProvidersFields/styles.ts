import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  list: {
    gap: Spacing.x3,
  },
  provider: {
    gap: Spacing.x2,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.bg,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x2,
  },
  grow: {
    flex: 1,
  },
  overrides: {
    flexDirection: 'row',
    gap: Spacing.x2,
  },
});

export default styles;
