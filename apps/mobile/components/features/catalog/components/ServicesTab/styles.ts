import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  toolbar: {
    gap: Spacing.x3,
    paddingHorizontal: Spacing.x4,
    paddingBottom: Spacing.x3,
  },
  links: {
    flexDirection: 'row',
    gap: Spacing.x2,
  },
  emptyCategory: {
    paddingVertical: Spacing.x2,
    paddingHorizontal: Spacing.x1,
  },
});

export default styles;
