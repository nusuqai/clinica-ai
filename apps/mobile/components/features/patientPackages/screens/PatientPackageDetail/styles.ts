import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  content: {
    gap: Spacing.x4,
    paddingBottom: Spacing.x6,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  balances: {
    gap: Spacing.x4,
  },
});

export default styles;
