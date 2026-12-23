import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  fields: {
    gap: Spacing.x4,
  },
  multiline: {
    minHeight: Spacing.x14 * 1.8,
    textAlignVertical: 'top',
  },
});

export default styles;
