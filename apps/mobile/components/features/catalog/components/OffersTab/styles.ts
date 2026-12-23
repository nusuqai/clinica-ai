import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  toolbar: {
    gap: Spacing.x2,
    paddingBottom: Spacing.x3,
  },
  summary: {
    paddingHorizontal: Spacing.x4,
  },
});

export default styles;
