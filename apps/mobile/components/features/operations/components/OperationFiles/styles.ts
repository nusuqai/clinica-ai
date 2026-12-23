import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  fileIcon: {
    width: Spacing.x10,
    height: Spacing.x10,
    borderRadius: Radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
});

export default styles;
