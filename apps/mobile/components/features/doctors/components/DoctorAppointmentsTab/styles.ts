import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x3,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
});

export default styles;
