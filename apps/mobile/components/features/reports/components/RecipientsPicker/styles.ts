import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  list: {
    gap: Spacing.x2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
    padding: Spacing.x3,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
  },
  rowSelected: {
    borderColor: COLORS[theme].border.action,
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  body: {
    flex: 1,
    gap: Spacing.x1,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x1,
  },
});

export default styles;
