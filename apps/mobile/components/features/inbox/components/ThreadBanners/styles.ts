import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  list: {
    gap: Spacing.x2,
    paddingHorizontal: Spacing.x3,
    paddingTop: Spacing.x2,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    padding: Spacing.x3,
    borderRadius: Radius.sm,
  },
  escalation: {
    backgroundColor: COLORS[theme].Surface.dangerSoft,
  },
  reminder: {
    backgroundColor: COLORS[theme].Surface.infoSoft,
  },
  body: {
    flex: 1,
    gap: 2,
  },
});

export default styles;
