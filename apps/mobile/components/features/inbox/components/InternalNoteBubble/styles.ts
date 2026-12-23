import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  card: {
    alignSelf: 'center',
    width: '92%',
    gap: Spacing.x1,
    padding: Spacing.x3,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS[theme].Surface.warning,
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
  },
  author: {
    flex: 1,
  },
});

export default styles;
