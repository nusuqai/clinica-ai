import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.successSoft,
  },
  noticeText: {
    flex: 1,
  },
  tabs: {
    marginHorizontal: -Spacing.x4,
    paddingHorizontal: Spacing.x4,
  },
});

export default styles;
