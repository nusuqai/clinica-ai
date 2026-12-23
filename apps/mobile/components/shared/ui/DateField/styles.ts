import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x1,
  },
  labelRow: {
    flexDirection: 'row',
    gap: Spacing.x1,
    marginBottom: Spacing.x1,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    height: Spacing.x12,
    paddingHorizontal: Spacing.x4,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: COLORS[theme].border.primary,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  fieldError: {
    borderColor: COLORS[theme].border.danger,
  },
  fieldDisabled: {
    opacity: 0.6,
  },
  value: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: COLORS[theme].Surface.overlay,
  },
  sheet: {
    gap: Spacing.x3,
    padding: Spacing.x5,
    paddingBottom: Spacing.x10,
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    backgroundColor: COLORS[theme].Surface.elevated,
  },
});

export default styles;
