import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import { moderateScale } from '@/constants/Metrics';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  fields: {
    gap: Spacing.x4,
  },
  multiline: {
    minHeight: moderateScale(140),
    textAlignVertical: 'top',
  },
  image: {
    width: '100%',
    height: moderateScale(180),
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  imageActions: {
    flexDirection: 'row',
    gap: Spacing.x2,
  },
  imageAction: {
    flex: 1,
  },
  imageSection: {
    gap: Spacing.x3,
  },
});

export default styles;
