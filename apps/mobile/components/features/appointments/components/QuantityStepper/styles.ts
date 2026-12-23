import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.x3,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
  },
  value: {
    minWidth: Spacing.x8,
  },
});

export default styles;
