import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import { getShadow } from '@/constants/Shadows';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x4,
  },
  boards: {
    flexDirection: 'row',
    gap: Spacing.x3,
  },
  nowBoard: {
    flex: 3,
    gap: Spacing.x1,
    padding: Spacing.x4,
    borderRadius: Radius.xl,
    backgroundColor: COLORS[theme].Surface.action,
    ...getShadow('md', theme),
  },
  nextBoard: {
    flex: 2,
    gap: Spacing.x1,
    padding: Spacing.x4,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  controls: {
    gap: Spacing.x2,
  },
  settings: {
    paddingHorizontal: Spacing.x4,
    borderRadius: Radius.lg,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  list: {
    gap: Spacing.x2,
  },
});

export default styles;
