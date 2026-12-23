import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  fields: {
    gap: Spacing.x4,
  },
  label: {
    marginBottom: Spacing.x2,
  },
  timeRow: {
    flexDirection: 'row',
    gap: Spacing.x3,
  },
  timeField: {
    flex: 1,
  },
  modes: {
    gap: Spacing.x2,
  },
  mode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: COLORS[theme].border.primary,
  },
  modeSelected: {
    borderColor: COLORS[theme].border.action,
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  modeText: {
    flex: 1,
    gap: 2,
  },
  multiline: {
    minHeight: Spacing.x14 * 2,
    textAlignVertical: 'top',
  },
});

export default styles;
