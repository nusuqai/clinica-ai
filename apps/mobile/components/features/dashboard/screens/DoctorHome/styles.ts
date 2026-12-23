import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import METRICS from '@/constants/Metrics';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  screen: {
    gap: Spacing.x5,
    paddingBottom: METRICS.tabBarClearance + Spacing.x4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x3,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
});

export default styles;
