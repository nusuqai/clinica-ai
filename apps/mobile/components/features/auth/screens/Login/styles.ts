import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import { getShadow } from '@/constants/Shadows';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x6,
    paddingVertical: Spacing.x8,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.x2,
  },
  formCard: {
    gap: Spacing.x4,
    padding: Spacing.x5,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: COLORS[theme].border.subtle,
    backgroundColor: COLORS[theme].Surface.primary,
    ...getShadow('md', theme),
  },
  forgot: {
    alignSelf: 'flex-end',
  },
  devPreview: {
    gap: Spacing.x2,
    padding: Spacing.x3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS[theme].border.primary,
  },
  devButtons: {
    flexDirection: 'row',
    gap: Spacing.x2,
  },
});

export default styles;
