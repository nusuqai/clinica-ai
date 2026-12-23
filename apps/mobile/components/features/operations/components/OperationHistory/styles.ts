import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  event: {
    flexDirection: 'row',
    gap: Spacing.x3,
  },
  rail: {
    alignItems: 'center',
    width: Spacing.x3,
  },
  dot: {
    width: Spacing.x3,
    height: Spacing.x3,
    marginTop: Spacing.x1,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].border.primary,
  },
  dotLatest: {
    backgroundColor: COLORS[theme].Surface.action,
  },
  line: {
    flex: 1,
    width: 2,
    marginVertical: 2,
    backgroundColor: COLORS[theme].border.subtle,
  },
  body: {
    flex: 1,
    gap: 2,
    paddingBottom: Spacing.x4,
  },
});

export default styles;
