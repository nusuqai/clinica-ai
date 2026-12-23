import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    paddingTop: Spacing.x3,
    paddingBottom: Spacing.x1,
  },
  title: {
    flex: 1,
  },
});

export default styles;
