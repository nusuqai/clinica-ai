import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  badgeRow: {
    flexDirection: 'row',
  },
  section: {
    gap: Spacing.x2,
    paddingTop: Spacing.x2,
  },
  sectionDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS[theme].border.subtle,
    paddingTop: Spacing.x3,
  },
  answer: {
    gap: 2,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  labelText: {
    flexShrink: 1,
  },
});

export default styles;
