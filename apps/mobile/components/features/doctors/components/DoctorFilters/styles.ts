import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.x2,
    paddingHorizontal: Spacing.x4,
  },
  field: {
    flex: 1,
  },
});

export default styles;
