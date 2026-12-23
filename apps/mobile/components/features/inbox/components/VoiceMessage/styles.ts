import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import { moderateScale } from '@/constants/Metrics';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    minWidth: moderateScale(200),
  },
  button: {
    width: Spacing.x9,
    height: Spacing.x9,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.action,
  },
  buttonOnAction: {
    backgroundColor: COLORS[theme].Surface.primary,
  },
  body: {
    flex: 1,
    gap: Spacing.x1,
  },
  track: {
    height: Spacing.x1,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    backgroundColor: COLORS[theme].border.primary,
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].Surface.accent,
  },
});

export default styles;
