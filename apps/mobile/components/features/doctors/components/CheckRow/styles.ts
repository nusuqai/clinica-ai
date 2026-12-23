import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x2,
    paddingVertical: Spacing.x2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
    minHeight: Spacing.x11,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  children: {
    paddingStart: Spacing.x8,
  },
});

export default styles;
