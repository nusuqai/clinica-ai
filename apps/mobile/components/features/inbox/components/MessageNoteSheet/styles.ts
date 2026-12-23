import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  section: {
    gap: Spacing.x2,
  },
  multiline: {
    minHeight: Spacing.x14 * 1.5,
    textAlignVertical: 'top',
  },
});

export default styles;
