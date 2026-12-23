import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.x3,
    paddingVertical: Spacing.x3,
  },
  item: {
    paddingVertical: Spacing.x1,
  },
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.x4,
  },
});

export default styles;
