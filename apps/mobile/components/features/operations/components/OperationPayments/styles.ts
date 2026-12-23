import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  totals: {
    flexDirection: 'row',
    gap: Spacing.x2,
    marginBottom: Spacing.x2,
  },
  total: {
    flex: 1,
    gap: 2,
    padding: Spacing.x3,
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  payment: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x3,
    paddingVertical: Spacing.x2,
  },
  paymentIcon: {
    width: Spacing.x9,
    height: Spacing.x9,
    borderRadius: Radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.successSoft,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
});

export default styles;
