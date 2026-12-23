import { StyleSheet } from 'react-native';
import { BadgeTone } from '@/components/shared/ui';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.x2,
  },
  labelBlock: {
    flex: 1,
  },
  track: {
    height: Spacing.x2,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].Surface.subtle,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
});

/** Solid bar colors per tone (the soft badge colors are too light for a bar). */
export const BAR_FILL_COLORS: Record<BadgeTone, string> = {
  neutral: COLORS[theme].icon.caption,
  primary: COLORS[theme].icon.action,
  success: COLORS[theme].Surface.success,
  warning: COLORS[theme].Surface.warning,
  danger: COLORS[theme].Surface.danger,
  info: COLORS[theme].Surface.info,
};

export default styles;
