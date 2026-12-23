import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  form: {
    gap: Spacing.x3,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  swatch: {
    width: Spacing.x8,
    height: Spacing.x8,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS[theme].Surface.transparent,
  },
  swatchActive: {
    borderColor: COLORS[theme].border.action,
  },
});

export default styles;
