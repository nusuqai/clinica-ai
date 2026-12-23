import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import { moderateScale } from '@/constants/Metrics';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  wrap: {
    maxWidth: '82%',
    gap: Spacing.x1,
  },
  wrapStart: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  wrapEnd: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  bubble: {
    paddingHorizontal: Spacing.x3,
    paddingTop: Spacing.x2,
    paddingBottom: Spacing.x1,
    borderRadius: Radius.md,
    gap: Spacing.x1,
  },
  user: {
    backgroundColor: COLORS[theme].Surface.primary,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    borderTopStartRadius: Radius.xs / 2,
  },
  admin: {
    backgroundColor: COLORS[theme].Surface.action,
    borderTopEndRadius: Radius.xs / 2,
  },
  agent: {
    backgroundColor: COLORS[theme].Surface.accentSoft,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    borderTopEndRadius: Radius.xs / 2,
  },
  pressed: {
    opacity: 0.85,
  },
  sender: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
  },
  quote: {
    borderStartWidth: 3,
    borderStartColor: COLORS[theme].Surface.accent,
    borderRadius: Radius.xs,
    paddingHorizontal: Spacing.x2,
    paddingVertical: Spacing.x1,
    backgroundColor: COLORS[theme].Surface.neutralSoft,
    gap: 2,
  },
  image: {
    width: moderateScale(220),
    height: moderateScale(220),
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  sticker: {
    width: moderateScale(120),
    height: moderateScale(120),
  },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    padding: Spacing.x2,
    borderRadius: Radius.xs,
    backgroundColor: COLORS[theme].Surface.neutralSoft,
    minWidth: moderateScale(180),
  },
  fileName: {
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.x1,
  },
  reaction: {
    marginTop: -Spacing.x2,
    marginHorizontal: Spacing.x2,
    paddingHorizontal: Spacing.x2,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].Surface.elevated,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
  },
  failed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
  },
  notes: {
    gap: Spacing.x1,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x1,
    paddingHorizontal: Spacing.x2,
    paddingVertical: Spacing.x1,
    borderRadius: Radius.xs,
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  noteText: {
    flexShrink: 1,
  },
});

export default styles;
