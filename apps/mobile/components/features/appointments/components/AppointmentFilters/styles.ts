import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  panel: {
    marginHorizontal: Spacing.x4,
    padding: Spacing.x3,
    gap: Spacing.x3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  clear: {
    alignSelf: 'flex-start',
  },
});

export default styles;
