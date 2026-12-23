import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  content: {
    gap: Spacing.x4,
    paddingBottom: Spacing.x6,
  },
  pair: {
    flexDirection: 'row',
    gap: Spacing.x3,
  },
  grow: {
    flex: 1,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x2,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.infoSoft,
  },
  noteText: {
    flex: 1,
  },
  dates: {
    flexDirection: 'row',
    gap: Spacing.x3,
  },
  multilineContainer: {
    height: 'auto',
    minHeight: Spacing.x14 * 2,
    alignItems: 'flex-start',
    paddingVertical: Spacing.x3,
  },
  multiline: {
    height: 'auto',
    minHeight: Spacing.x14 * 2 - Spacing.x6,
    textAlignVertical: 'top',
  },
});

export default styles;
