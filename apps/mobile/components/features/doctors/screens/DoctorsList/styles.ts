import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  header: {
    gap: Spacing.x3,
    paddingTop: Spacing.x3,
    paddingBottom: Spacing.x3,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    paddingHorizontal: Spacing.x4,
  },
  search: {
    flex: 1,
  },
  chips: {
    paddingHorizontal: Spacing.x4,
  },
});

export default styles;
