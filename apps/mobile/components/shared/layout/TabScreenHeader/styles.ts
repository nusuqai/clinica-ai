import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x3,
    paddingTop: Spacing.x3,
    paddingBottom: Spacing.x3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
    paddingHorizontal: Spacing.x4,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
});

export default styles;
