import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import { getShadow } from '@/constants/Shadows';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
    padding: Spacing.x4,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
    ...getShadow('sm', theme),
  },
  cardDanger: {
    borderColor: COLORS[theme].border.danger,
  },
  cardWarning: {
    borderColor: COLORS[theme].Surface.warning,
  },
  iconChip: {
    width: Spacing.x11,
    height: Spacing.x11,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  chipDanger: {
    backgroundColor: COLORS[theme].Surface.dangerSoft,
  },
  chipWarning: {
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  body: {
    flex: 1,
    gap: 2,
  },
});

export default styles;
