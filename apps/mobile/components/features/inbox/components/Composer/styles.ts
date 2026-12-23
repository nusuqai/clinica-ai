import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import FontFamily from '@/constants/FontFamily';
import { moderateScale } from '@/constants/Metrics';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.x3,
    paddingTop: Spacing.x2,
    gap: Spacing.x2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS[theme].border.primary,
    backgroundColor: COLORS[theme].Surface.bg,
  },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    paddingHorizontal: Spacing.x3,
    paddingVertical: Spacing.x2,
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.primary,
    borderStartWidth: 3,
    borderStartColor: COLORS[theme].Surface.accent,
  },
  noteStrip: {
    backgroundColor: COLORS[theme].Surface.warningSoft,
    borderStartColor: COLORS[theme].Surface.warning,
  },
  stripBody: {
    flex: 1,
    gap: 2,
  },
  thumb: {
    width: Spacing.x12,
    height: Spacing.x12,
    borderRadius: Radius.xs,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  numberChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x1,
    paddingHorizontal: Spacing.x3,
    paddingVertical: Spacing.x1,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].Surface.neutralSoft,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.x2,
  },
  tool: {
    width: Spacing.x10,
    height: Spacing.x10,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolActive: {
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  inputWrap: {
    flex: 1,
    minHeight: Spacing.x10,
    justifyContent: 'center',
    paddingHorizontal: Spacing.x3,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: COLORS[theme].border.primary,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  inputWrapNote: {
    borderColor: COLORS[theme].Surface.warning,
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  input: {
    maxHeight: moderateScale(120),
    paddingVertical: Spacing.x2,
    fontFamily: FontFamily.font400,
    fontSize: moderateScale(15),
    color: COLORS[theme].text.heading,
    textAlignVertical: 'center',
  },
  sendButton: {
    width: Spacing.x10,
    height: Spacing.x10,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.action,
  },
  sendDisabled: {
    backgroundColor: COLORS[theme].Surface.actionDisabled,
  },
  recording: {
    flex: 1,
    minHeight: Spacing.x10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    paddingHorizontal: Spacing.x3,
    borderRadius: Radius.lg,
    backgroundColor: COLORS[theme].Surface.dangerSoft,
  },
  recordingDot: {
    width: Spacing.x2,
    height: Spacing.x2,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].Surface.danger,
  },
  expired: {
    gap: Spacing.x2,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.warningSoft,
  },
  expiredHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x2,
  },
  expiredText: {
    flex: 1,
  },
  expiredActions: {
    flexDirection: 'row',
    gap: Spacing.x2,
  },
  expiredAction: {
    flex: 1,
  },
});

export default styles;
