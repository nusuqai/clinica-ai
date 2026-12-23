import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  stars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
  },
  rating: {
    marginStart: Spacing.x2,
  },
});

export default styles;
