import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  chip: {
    flexBasis: '30%',
    flexGrow: 1,
    minHeight: Spacing.x12,
    paddingHorizontal: Spacing.x2,
    paddingVertical: Spacing.x2,
    gap: 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: COLORS[theme].border.primary,
    backgroundColor: COLORS[theme].Surface.successSoft,
  },
  blocked: {
    borderColor: COLORS[theme].border.danger,
    backgroundColor: COLORS[theme].Surface.dangerSoft,
  },
  booked: {
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.infoSoft,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
  },
  ltr: {
    writingDirection: 'ltr',
  },
});

export default styles;
