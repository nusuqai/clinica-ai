import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const surface = COLORS[theme].Surface;

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x2,
    padding: Spacing.x3,
    borderRadius: Radius.sm,
  },
  body: {
    flex: 1,
    gap: Spacing.x2,
  },
  info: { backgroundColor: surface.infoSoft },
  success: { backgroundColor: surface.successSoft },
  warning: { backgroundColor: surface.warningSoft },
  danger: { backgroundColor: surface.dangerSoft },
  neutral: { backgroundColor: surface.neutralSoft },
});

export default styles;
