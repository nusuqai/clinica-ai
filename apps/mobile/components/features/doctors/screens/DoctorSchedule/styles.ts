import { StyleSheet } from 'react-native';
import METRICS from '@/constants/Metrics';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  screen: {
    gap: Spacing.x5,
    paddingBottom: METRICS.tabBarClearance + Spacing.x4,
  },
  header: {
    gap: 2,
  },
});

export default styles;
