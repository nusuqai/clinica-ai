import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import { getShadow } from '@/constants/Shadows';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: Spacing.x1,
    gap: Spacing.x1,
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: Spacing.x9,
    borderRadius: Radius.xs,
  },
  segmentActive: {
    backgroundColor: COLORS[theme].Surface.primary,
    ...getShadow('sm', theme),
  },
});

export default styles;
