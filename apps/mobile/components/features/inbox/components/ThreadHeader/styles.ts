import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.x3,
    paddingTop: Spacing.x2,
    paddingBottom: Spacing.x2,
    gap: Spacing.x2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS[theme].border.primary,
    backgroundColor: COLORS[theme].Surface.bg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  identity: {
    flex: 1,
    gap: 2,
  },
  ltr: {
    writingDirection: 'ltr',
    alignSelf: 'flex-start',
  },
  subBar: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.x2,
    paddingStart: Spacing.x1,
  },
  aiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
    paddingHorizontal: Spacing.x3,
    paddingVertical: Spacing.x1,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  aiOn: {
    backgroundColor: COLORS[theme].Surface.successSoft,
    borderColor: COLORS[theme].Surface.success,
  },
  aiOff: {
    backgroundColor: COLORS[theme].Surface.neutralSoft,
    borderColor: COLORS[theme].border.primary,
  },
  assignee: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
});

export default styles;
