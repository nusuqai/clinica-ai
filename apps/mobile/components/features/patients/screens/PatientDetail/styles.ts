import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  sections: {
    gap: Spacing.x4,
    paddingBottom: Spacing.x10,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.successSoft,
  },
  noticeWarning: {
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  noticeText: {
    flex: 1,
  },
});

export default styles;
