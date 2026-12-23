import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

export const SPINNER_COLOR = COLORS[theme].icon.action;

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x2,
  },
  results: {
    paddingHorizontal: Spacing.x3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
  spinner: {
    paddingVertical: Spacing.x4,
  },
  empty: {
    paddingVertical: Spacing.x4,
    textAlign: 'center',
  },
  selected: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  flex: {
    flex: 1,
  },
  ltr: {
    writingDirection: 'ltr',
    alignSelf: 'flex-start',
  },
});

export default styles;
