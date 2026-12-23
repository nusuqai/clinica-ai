import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  list: {
    gap: Spacing.x3,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x2,
  },
  cell: {
    flex: 1,
  },
  remove: {
    paddingTop: Spacing.x2,
  },
});

export default styles;
