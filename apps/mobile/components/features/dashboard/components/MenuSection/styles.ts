import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import { getShadow } from '@/constants/Shadows';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  section: {
    gap: Spacing.x2,
  },
  title: {
    marginStart: Spacing.x1,
    letterSpacing: 0.6,
  },
  card: {
    paddingHorizontal: Spacing.x4,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
    ...getShadow('sm', theme),
  },
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
  iconChip: {
    width: Spacing.x10,
    height: Spacing.x10,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
});

export default styles;
