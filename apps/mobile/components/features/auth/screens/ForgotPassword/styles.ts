import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x6,
    paddingVertical: Spacing.x6,
  },
  header: {
    gap: Spacing.x2,
  },
  iconChip: {
    width: Spacing.x14,
    height: Spacing.x14,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.x3,
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  form: {
    gap: Spacing.x4,
  },
});

export default styles;
