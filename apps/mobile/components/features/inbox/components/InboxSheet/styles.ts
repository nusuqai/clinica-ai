import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import METRICS from '@/constants/Metrics';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS[theme].Surface.overlay,
  },
  panel: {
    maxHeight: METRICS.screenHeight * 0.88,
    backgroundColor: COLORS[theme].Surface.elevated,
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    paddingTop: Spacing.x2,
  },
  handle: {
    alignSelf: 'center',
    width: Spacing.x10,
    height: Spacing.x1,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].border.primary,
    marginBottom: Spacing.x2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    paddingHorizontal: Spacing.x4,
    paddingBottom: Spacing.x2,
  },
  title: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.x4,
    paddingBottom: Spacing.x4,
    gap: Spacing.x4,
  },
  footer: {
    paddingHorizontal: Spacing.x4,
    paddingTop: Spacing.x3,
    gap: Spacing.x2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS[theme].border.subtle,
  },
});

export default styles;
