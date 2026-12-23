import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  section: {
    gap: Spacing.x2,
  },
  customRow: {
    flexDirection: 'row',
    gap: Spacing.x3,
  },
  customField: {
    flex: 1,
  },
  multiline: {
    minHeight: Spacing.x14 * 1.5,
    textAlignVertical: 'top',
  },
});

export default styles;
