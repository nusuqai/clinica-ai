import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  heading: {
    gap: 2,
  },
  list: {
    gap: Spacing.x3,
  },
  addButton: {
    alignSelf: 'flex-start',
  },
  unpaid: {
    gap: Spacing.x3,
    padding: Spacing.x4,
    borderRadius: Radius.lg,
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  unpaidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
    minHeight: Spacing.x11,
  },
  unpaidText: {
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.x3,
  },
  footerMain: {
    flex: 1,
  },
});

export default styles;
