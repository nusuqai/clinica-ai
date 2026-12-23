import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  section: {
    gap: Spacing.x2,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.x3,
  },
  action: {
    flex: 1,
  },
});

export default styles;
