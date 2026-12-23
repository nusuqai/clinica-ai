import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.x3,
    paddingVertical: Spacing.x2,
  },
  stacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: Spacing.x1,
  },
  labelBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  value: {
    flexShrink: 1,
    textAlign: 'right',
  },
});

export default styles;
