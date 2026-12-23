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
  flex: {
    flex: 1,
    gap: Spacing.x1,
  },
  benefits: {
    gap: Spacing.x2,
  },
  benefit: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
  },
  statusIcon: {
    width: Spacing.x12,
    height: Spacing.x12,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.neutralSoft,
  },
  statusIconLinked: {
    backgroundColor: COLORS[theme].Surface.successSoft,
  },
  ltr: {
    writingDirection: 'ltr',
  },
  actions: {
    gap: Spacing.x2,
  },
  codeCard: {
    alignItems: 'center',
    gap: Spacing.x2,
    padding: Spacing.x4,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  code: {
    letterSpacing: 4,
    writingDirection: 'ltr',
  },
  expiry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
  },
});

export default styles;
