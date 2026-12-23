import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x2,
    paddingVertical: Spacing.x3,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
  },
  number: {
    width: Spacing.x10,
    height: Spacing.x10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  text: {
    flex: 1,
    gap: 2,
  },
});

export default styles;
