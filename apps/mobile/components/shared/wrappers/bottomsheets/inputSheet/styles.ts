import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  body: {
    gap: Spacing.x4,
    paddingBottom: Spacing.x6,
  },
  multiline: {
    minHeight: Spacing.x14 * 1.5,
    textAlignVertical: 'top',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.x2,
  },
});

export default styles;
