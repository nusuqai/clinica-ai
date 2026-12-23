import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  rows: {
    gap: Spacing.x1,
  },
  stackedValue: {
    gap: 2,
  },
  queue: {
    flexDirection: 'row',
    gap: Spacing.x2,
  },
  queueCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: Spacing.x3,
    paddingHorizontal: Spacing.x2,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  queueCellPrimary: {
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x2,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.infoSoft,
  },
  hintText: {
    flex: 1,
  },
});

export default styles;
