import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import { getShadow } from '@/constants/Shadows';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    end: Spacing.x4,
    height: Spacing.x14,
    minWidth: Spacing.x14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.x2,
    borderRadius: Radius.lg,
    backgroundColor: COLORS[theme].Surface.action,
    ...getShadow('lg', theme, 'action'),
  },
  extended: {
    paddingHorizontal: Spacing.x5,
  },
});

export default styles;
