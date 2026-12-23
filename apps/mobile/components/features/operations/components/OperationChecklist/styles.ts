import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  list: {
    gap: Spacing.x3,
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
  },
  flex: {
    flex: 1,
  },
  doneText: {
    textDecorationLine: 'line-through',
  },
});

export default styles;
