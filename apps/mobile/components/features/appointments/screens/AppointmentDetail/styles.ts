import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import { getShadow } from '@/constants/Shadows';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  hero: {
    gap: Spacing.x3,
    padding: Spacing.x4,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
    ...getShadow('sm', theme),
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.x2,
  },
  heroTitle: {
    gap: 2,
  },
  secondaryActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  secondaryAction: {
    flexGrow: 1,
  },
});

export default styles;
