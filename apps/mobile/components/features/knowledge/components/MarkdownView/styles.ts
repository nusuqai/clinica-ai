import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x3,
  },
  heading: {
    marginTop: Spacing.x2,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x2,
    paddingStart: Spacing.x1,
  },
  bullet: {
    width: Spacing.x1 + 2,
    height: Spacing.x1 + 2,
    borderRadius: Radius.pill,
    marginTop: Spacing.x2,
    backgroundColor: COLORS[theme].icon.action,
  },
  listText: {
    flex: 1,
  },
  quote: {
    borderStartWidth: 3,
    borderStartColor: COLORS[theme].border.primary,
    paddingStart: Spacing.x3,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
});

export default styles;
