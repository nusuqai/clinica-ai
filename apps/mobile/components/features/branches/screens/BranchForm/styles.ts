import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  screen: {
    paddingBottom: Spacing.x10,
  },
  sections: {
    gap: Spacing.x4,
  },
  fields: {
    gap: Spacing.x4,
  },
  multiline: {
    minHeight: Spacing.x14 * 2,
    textAlignVertical: 'top',
  },
  ltr: {
    writingDirection: 'ltr',
  },
});

export default styles;
