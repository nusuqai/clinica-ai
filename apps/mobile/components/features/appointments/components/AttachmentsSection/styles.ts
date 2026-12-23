import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
  fileIcon: {
    width: Spacing.x10,
    height: Spacing.x10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  uploading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    paddingVertical: Spacing.x2,
  },
});

export default styles;
