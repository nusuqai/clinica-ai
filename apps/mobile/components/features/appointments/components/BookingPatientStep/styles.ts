import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x4,
  },
  results: {
    gap: Spacing.x2,
  },
  selected: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
    padding: Spacing.x4,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: COLORS[theme].border.action,
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  selectedBody: {
    flex: 1,
    gap: 2,
  },
  phone: {
    writingDirection: 'ltr',
    alignSelf: 'flex-start',
  },
  fields: {
    gap: Spacing.x4,
  },
});

export default styles;
