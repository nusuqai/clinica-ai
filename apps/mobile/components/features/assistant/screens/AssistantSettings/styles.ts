import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  fields: {
    gap: Spacing.x4,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
  eventIcon: {
    width: Spacing.x9,
    height: Spacing.x9,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  personalIcon: {
    backgroundColor: COLORS[theme].Surface.neutralSoft,
  },
  personalRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x3,
    paddingVertical: Spacing.x3,
  },
  personalText: {
    flex: 1,
    gap: 2,
  },
  ltr: {
    writingDirection: 'ltr',
  },
});

export default styles;
