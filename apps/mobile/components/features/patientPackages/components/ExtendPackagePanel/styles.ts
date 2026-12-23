import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  fields: {
    gap: Spacing.x4,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.x2,
  },
  grow: {
    flex: 1,
  },
  multiline: {
    minHeight: Spacing.x14 * 1.5,
    textAlignVertical: 'top',
  },
});

export default styles;
