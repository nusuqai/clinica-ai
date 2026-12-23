import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  screen: {
    gap: Spacing.x4,
  },
  content: {
    gap: Spacing.x4,
  },
  titleBlock: {
    gap: Spacing.x2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    flexWrap: 'wrap',
  },
});

export default styles;
