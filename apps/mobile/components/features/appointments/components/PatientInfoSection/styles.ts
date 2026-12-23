import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  phone: {
    writingDirection: 'ltr',
    alignSelf: 'flex-start',
  },
  link: {
    alignSelf: 'flex-start',
  },
});

export default styles;
