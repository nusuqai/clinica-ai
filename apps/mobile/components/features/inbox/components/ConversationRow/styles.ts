import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x3,
    paddingVertical: Spacing.x3,
    paddingHorizontal: Spacing.x3,
    borderRadius: Radius.lg,
    backgroundColor: COLORS[theme].Surface.primary,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
  },
  rowUnread: {
    borderColor: COLORS[theme].border.primary,
  },
  pressed: {
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  avatarWrap: {
    position: 'relative',
  },
  channelBadge: {
    position: 'absolute',
    bottom: -2,
    end: -2,
    width: Spacing.x5,
    height: Spacing.x5,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.elevated,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
  },
  escalationDot: {
    position: 'absolute',
    top: 0,
    start: 0,
    width: Spacing.x3,
    height: Spacing.x3,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].Surface.danger,
    borderWidth: 2,
    borderColor: COLORS[theme].Surface.primary,
  },
  body: {
    flex: 1,
    gap: Spacing.x1,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  name: {
    flex: 1,
  },
  ltr: {
    writingDirection: 'ltr',
  },
  previewLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  preview: {
    flex: 1,
  },
  unread: {
    minWidth: Spacing.x5,
    height: Spacing.x5,
    paddingHorizontal: Spacing.x1,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.accent,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.x2,
  },
  assignee: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  menuButton: {
    padding: Spacing.x1,
    marginTop: -Spacing.x1,
    marginEnd: -Spacing.x1,
  },
});

export default styles;
