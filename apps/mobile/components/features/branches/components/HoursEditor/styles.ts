import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x3,
  },
  day: {
    gap: Spacing.x2,
    paddingBottom: Spacing.x3,
    borderBottomWidth: 1,
    borderBottomColor: COLORS[theme].border.subtle,
  },
  times: {
    flexDirection: 'row',
    gap: Spacing.x3,
  },
  time: {
    flex: 1,
  },
});

export default styles;
