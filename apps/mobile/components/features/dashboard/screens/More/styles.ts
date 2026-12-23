import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import METRICS from '@/constants/Metrics';
import Radius from '@/constants/Radius';
import { getShadow } from '@/constants/Shadows';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  screen: {
    gap: Spacing.x5,
    paddingBottom: METRICS.tabBarClearance + Spacing.x4,
  },
  accountCard: {
    paddingHorizontal: Spacing.x4,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
    ...getShadow('sm', theme),
  },
});

export default styles;
