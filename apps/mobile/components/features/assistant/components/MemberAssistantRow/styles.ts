import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
    paddingVertical: Spacing.x3,
  },
  body: {
    flex: 1,
    gap: Spacing.x1,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  ltr: {
    writingDirection: 'ltr',
  },
});

export default styles;
