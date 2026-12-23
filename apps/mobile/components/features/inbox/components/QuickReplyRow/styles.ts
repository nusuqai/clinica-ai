import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  thumb: {
    width: Spacing.x11,
    height: Spacing.x11,
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  iconChip: {
    width: Spacing.x11,
    height: Spacing.x11,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    marginTop: Spacing.x1,
  },
});

export default styles;
