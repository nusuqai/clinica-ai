import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import { getShadow } from '@/constants/Shadows';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

/** ProgressLine takes raw colors. */
export const PROGRESS_COLORS = {
  track: COLORS[theme].Surface.subtle,
  fill: COLORS[theme].Surface.action,
};

const styles = StyleSheet.create({
  row: {
    gap: Spacing.x1,
    paddingVertical: Spacing.x2,
  },
  card: {
    gap: Spacing.x2,
    padding: Spacing.x4,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
    ...getShadow('sm', theme),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  flex: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.x4,
    paddingTop: Spacing.x2,
    borderTopWidth: 1,
    borderTopColor: COLORS[theme].border.subtle,
  },
  progress: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  progressBar: {
    flex: 1,
  },
});

export default styles;
