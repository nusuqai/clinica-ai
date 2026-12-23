import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  list: {
    gap: Spacing.x2,
  },
  branch: {
    gap: Spacing.x2,
    paddingBottom: Spacing.x2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS[theme].border.subtle,
  },
  name: {
    paddingVertical: Spacing.x1,
  },
});

export default styles;
