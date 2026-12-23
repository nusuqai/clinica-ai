import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  card: {
    gap: Spacing.x3,
    padding: Spacing.x4,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  cardInactive: {
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x3,
  },
  dayChip: {
    minWidth: Spacing.x14,
    paddingHorizontal: Spacing.x2,
    paddingVertical: Spacing.x2,
    alignItems: 'center',
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  ltr: {
    writingDirection: 'ltr',
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  details: {
    gap: Spacing.x1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.x2,
    paddingTop: Spacing.x3,
    borderTopWidth: 1,
    borderTopColor: COLORS[theme].border.subtle,
  },
  activeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
});

export default styles;
