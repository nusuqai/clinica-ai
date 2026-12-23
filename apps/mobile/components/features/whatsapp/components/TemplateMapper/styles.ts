import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x3,
  },
  preview: {
    gap: Spacing.x1,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    borderTopStartRadius: Radius.xs,
    backgroundColor: COLORS[theme].Surface.successSoft,
  },
  variables: {
    gap: Spacing.x2,
  },
  variableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
  },
  variableIndex: {
    minWidth: Spacing.x12,
    paddingVertical: Spacing.x1,
    paddingHorizontal: Spacing.x2,
    borderRadius: Radius.xs,
    alignItems: 'center',
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  variablePicker: {
    flex: 1,
  },
});

export default styles;
