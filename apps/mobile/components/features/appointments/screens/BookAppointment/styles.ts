import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  summary: {
    gap: Spacing.x1,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.x3,
    paddingTop: Spacing.x2,
  },
  footerMain: {
    flex: 1,
  },
});

export default styles;
