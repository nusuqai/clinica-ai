import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.x2,
    paddingVertical: Spacing.x12,
    paddingHorizontal: Spacing.x6,
  },
  compact: {
    paddingVertical: Spacing.x6,
  },
  iconChip: {
    width: Spacing.x14,
    height: Spacing.x14,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.x2,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  iconChipCompact: {
    width: Spacing.x10,
    height: Spacing.x10,
    borderRadius: Radius.sm,
  },
  action: {
    marginTop: Spacing.x3,
  },
});

export default styles;
