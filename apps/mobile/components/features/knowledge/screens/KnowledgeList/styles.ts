import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  header: {
    gap: Spacing.x3,
    paddingHorizontal: Spacing.x4,
    paddingTop: Spacing.x3,
    paddingBottom: Spacing.x2,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    padding: Spacing.x3,
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.infoSoft,
  },
  noticeText: {
    flex: 1,
  },
});

export default styles;
