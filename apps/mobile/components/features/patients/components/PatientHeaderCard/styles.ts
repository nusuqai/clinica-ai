import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import { getShadow } from '@/constants/Shadows';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  card: {
    gap: Spacing.x4,
    padding: Spacing.x5,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
    ...getShadow('md', theme),
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x4,
  },
  identityText: {
    flex: 1,
    gap: Spacing.x2,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  contact: {
    gap: Spacing.x2,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  /** Phone numbers read left-to-right even in Arabic. */
  ltr: {
    writingDirection: 'ltr',
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.x3,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: COLORS[theme].border.primary,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.x2,
  },
});

export default styles;
