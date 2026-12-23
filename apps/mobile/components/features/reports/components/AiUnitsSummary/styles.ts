import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x3,
  },
  hero: {
    gap: 2,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    flexWrap: 'wrap',
  },
});

export default styles;
