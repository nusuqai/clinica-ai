import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  panel: {
    gap: Spacing.x3,
    padding: Spacing.x3,
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.x2,
  },
});

export const PROGRESS_TRACK_COLOR = COLORS[theme].border.primary;
export const PROGRESS_FILL_COLOR = COLORS[theme].icon.action;

export default styles;
