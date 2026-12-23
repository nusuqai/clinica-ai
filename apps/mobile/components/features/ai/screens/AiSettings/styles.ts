import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  screen: {
    gap: Spacing.x4,
  },
  content: {
    gap: Spacing.x4,
  },
  balance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
  },
  balanceIcon: {
    width: Spacing.x12,
    height: Spacing.x12,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  iconDanger: {
    backgroundColor: COLORS[theme].Surface.dangerSoft,
  },
  iconWarning: {
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  balanceText: {
    flex: 1,
    gap: 2,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    padding: Spacing.x3,
    borderRadius: Radius.sm,
  },
  noticeDanger: {
    backgroundColor: COLORS[theme].Surface.dangerSoft,
  },
  noticeWarning: {
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  noticeText: {
    flex: 1,
  },
  switches: {
    gap: Spacing.x3,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
  },
  stepperInput: {
    flex: 1,
  },
});

export default styles;
