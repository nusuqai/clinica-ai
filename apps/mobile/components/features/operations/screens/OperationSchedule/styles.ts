import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  screen: {
    paddingBottom: Spacing.x10,
  },
  sections: {
    gap: Spacing.x4,
  },
  fields: {
    gap: Spacing.x4,
  },
  warning: {
    gap: Spacing.x2,
    padding: Spacing.x4,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  flex: {
    flex: 1,
  },
});

export default styles;
