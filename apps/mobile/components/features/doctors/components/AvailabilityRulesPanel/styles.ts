import { StyleSheet } from 'react-native';
import Spacing from '@/constants/Spacing';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.x2,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
});

export default styles;
