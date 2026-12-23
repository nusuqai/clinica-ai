import { StyleSheet } from 'react-native';
import METRICS from '@/constants/Metrics';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
});

/** Padding for lists in stack screens (room for a FAB). */
export const LIST_CONTENT_STYLE = {
  paddingHorizontal: Spacing.x4,
  paddingTop: Spacing.x1,
  paddingBottom: Spacing.x14 * 2,
};

/** Padding for lists in tab screens (room for the floating tab bar and a FAB). */
export const TAB_LIST_CONTENT_STYLE = {
  ...LIST_CONTENT_STYLE,
  paddingBottom: METRICS.tabBarClearance + Spacing.x14 + Spacing.x4,
};

export default styles;
