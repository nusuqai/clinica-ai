import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x1,
  },
  branches: {
    marginStart: Spacing.x6,
    paddingStart: Spacing.x3,
    borderStartWidth: 2,
    borderStartColor: COLORS[theme].border.subtle,
  },
});

export default styles;
