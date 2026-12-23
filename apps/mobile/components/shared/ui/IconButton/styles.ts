import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  button: {
    width: Spacing.x11,
    height: Spacing.x11,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
  },
  primary: {
    borderColor: COLORS[theme].Surface.action,
    backgroundColor: COLORS[theme].Surface.action,
  },
  disabled: {
    opacity: 0.5,
  },
});

export default styles;
