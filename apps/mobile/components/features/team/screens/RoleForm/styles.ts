import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  fields: {
    gap: Spacing.x4,
  },
  multiline: {
    minHeight: Spacing.x14 * 1.5,
    textAlignVertical: 'top',
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x2,
    padding: Spacing.x3,
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.infoSoft,
  },
  blocked: {
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  hintText: {
    flex: 1,
  },
  danger: {
    gap: Spacing.x3,
  },
});

export default styles;
