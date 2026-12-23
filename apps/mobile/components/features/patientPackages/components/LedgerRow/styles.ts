import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x3,
    paddingVertical: Spacing.x3,
    borderBottomWidth: 1,
    borderBottomColor: COLORS[theme].border.subtle,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  /** Signed quantities read left-to-right ("-2", "+10"). */
  quantity: {
    writingDirection: 'ltr',
  },
});

export default styles;
