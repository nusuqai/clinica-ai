import { StyleSheet, ViewStyle } from 'react-native';
import { iconsColorType, textColorType } from '@/@types/mainTypes';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';
import { BadgeTone } from './types';

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.x1,
    paddingHorizontal: Spacing.x2,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  badgeMd: {
    paddingHorizontal: Spacing.x3,
    paddingVertical: Spacing.x1,
  },
});

const surface = COLORS[theme].Surface;

export const TONE_STYLES: Record<
  BadgeTone,
  { container: ViewStyle; text: textColorType; icon: iconsColorType }
> = {
  neutral: { container: { backgroundColor: surface.neutralSoft }, text: 'body', icon: 'secondary' },
  primary: { container: { backgroundColor: surface.actionSoft }, text: 'primary', icon: 'action' },
  success: {
    container: { backgroundColor: surface.successSoft },
    text: 'success',
    icon: 'success',
  },
  warning: {
    container: { backgroundColor: surface.warningSoft },
    text: 'warning',
    icon: 'warning',
  },
  danger: { container: { backgroundColor: surface.dangerSoft }, text: 'danger', icon: 'danger' },
  info: { container: { backgroundColor: surface.infoSoft }, text: 'info', icon: 'info' },
};

export default styles;
