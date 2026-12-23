import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  search: {
    paddingHorizontal: Spacing.x4,
  },
  filterButton: {
    position: 'relative',
  },
  filterDot: {
    position: 'absolute',
    top: 2,
    end: 2,
    width: Spacing.x2,
    height: Spacing.x2,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].Surface.accent,
  },
});

export default styles;
