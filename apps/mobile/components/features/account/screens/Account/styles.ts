import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import { getShadow } from '@/constants/Shadows';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  screen: {
    gap: Spacing.x4,
    paddingBottom: Spacing.x10,
  },
  profileCard: {
    alignItems: 'center',
    gap: Spacing.x2,
    padding: Spacing.x6,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
    ...getShadow('md', theme),
  },
  services: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  preference: {
    gap: Spacing.x2,
    paddingVertical: Spacing.x2,
  },
  preferenceLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
});

export default styles;
