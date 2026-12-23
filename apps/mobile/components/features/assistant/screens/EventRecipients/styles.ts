import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
  hint: {
    paddingBottom: Spacing.x2,
  },
});

export default styles;
