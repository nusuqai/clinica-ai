import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.x1,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
    paddingHorizontal: Spacing.x2,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].Surface.neutralSoft,
  },
  chipMd: {
    paddingVertical: Spacing.x1,
  },
});

export default styles;
