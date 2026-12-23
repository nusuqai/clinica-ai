import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  header: {
    gap: Spacing.x3,
    paddingTop: Spacing.x3,
    paddingBottom: Spacing.x3,
    paddingHorizontal: Spacing.x4,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x2,
  },
  addInput: {
    flex: 1,
  },
});

export default styles;
