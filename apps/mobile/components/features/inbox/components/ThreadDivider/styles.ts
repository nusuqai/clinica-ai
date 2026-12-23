import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.x2,
    paddingVertical: Spacing.x2,
  },
  pill: {
    paddingHorizontal: Spacing.x3,
    paddingVertical: Spacing.x1,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].Surface.neutralSoft,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS[theme].border.primary,
  },
  session: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
  },
});

export default styles;
