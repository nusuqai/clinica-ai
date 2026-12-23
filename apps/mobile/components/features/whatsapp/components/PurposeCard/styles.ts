import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import { moderateScale } from '@/constants/Metrics';
import Radius from '@/constants/Radius';
import { getShadow } from '@/constants/Shadows';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
    ...getShadow('sm', theme),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
    padding: Spacing.x4,
  },
  iconChip: {
    width: Spacing.x10,
    height: Spacing.x10,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  body: {
    gap: Spacing.x4,
    paddingHorizontal: Spacing.x4,
    paddingBottom: Spacing.x4,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
  message: {
    minHeight: moderateScale(120),
    textAlignVertical: 'top',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.x3,
  },
  action: {
    flex: 1,
  },
});

export default styles;
