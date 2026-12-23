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
  messageInput: {
    minHeight: Spacing.x14 * 4,
    textAlignVertical: 'top',
  },
  recipient: {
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
