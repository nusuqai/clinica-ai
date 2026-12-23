import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
  },
  text: {
    flex: 1,
    gap: 2,
  },
});

export default styles;
