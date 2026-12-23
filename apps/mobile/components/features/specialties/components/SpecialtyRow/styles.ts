import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  icon: {
    width: Spacing.x10,
    height: Spacing.x10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
  },
});

export default styles;
