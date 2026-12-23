import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
    paddingVertical: Spacing.x3,
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    flex: 1,
    gap: 2,
  },
});

export default styles;
