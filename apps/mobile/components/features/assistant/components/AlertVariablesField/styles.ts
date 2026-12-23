import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x3,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.x2,
  },
  variable: {
    width: Spacing.x14 * 1.4,
  },
  source: {
    flex: 1,
  },
  ltr: {
    writingDirection: 'ltr',
    textAlign: 'center',
  },
  remove: {
    paddingBottom: Spacing.x2,
  },
});

export default styles;
