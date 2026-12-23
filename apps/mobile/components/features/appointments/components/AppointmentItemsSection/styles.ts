import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x3,
    paddingVertical: Spacing.x3,
  },
  itemBody: {
    flex: 1,
    gap: Spacing.x1,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x1,
  },
  price: {
    alignItems: 'flex-end',
    gap: 2,
  },
  struck: {
    textDecorationLine: 'line-through',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.x3,
    borderTopWidth: 1,
    borderTopColor: COLORS[theme].border.primary,
  },
  priceAction: {
    alignSelf: 'flex-start',
  },
});

export default styles;
