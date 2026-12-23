import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  list: {
    gap: Spacing.x2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

export default styles;
