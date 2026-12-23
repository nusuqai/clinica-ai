import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  body: {
    gap: Spacing.x1,
    paddingBottom: Spacing.x6,
  },
  title: {
    marginBottom: Spacing.x2,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
    paddingVertical: Spacing.x3,
    paddingHorizontal: Spacing.x3,
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.transparent,
  },
});

export default styles;
