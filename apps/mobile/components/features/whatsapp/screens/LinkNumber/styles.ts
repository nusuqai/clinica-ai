import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import { moderateScale } from '@/constants/Metrics';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const QR_SIZE = moderateScale(240);

const styles = StyleSheet.create({
  screen: {
    gap: Spacing.x4,
  },
  content: {
    gap: Spacing.x4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qrFrame: {
    alignSelf: 'center',
    padding: Spacing.x3,
    borderRadius: Radius.md,
    // A QR code needs a light quiet zone to scan, in both themes.
    backgroundColor: COLORS.light.Surface.primary,
    borderWidth: 1,
    borderColor: COLORS[theme].border.primary,
  },
  qr: {
    width: QR_SIZE,
    height: QR_SIZE,
  },
  qrPlaceholder: {
    gap: Spacing.x2,
    alignItems: 'center',
  },
  codeBlock: {
    gap: Spacing.x3,
  },
  phoneInput: {
    writingDirection: 'ltr',
  },
  codeCard: {
    alignItems: 'center',
    gap: Spacing.x2,
    padding: Spacing.x4,
    borderRadius: Radius.md,
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  code: {
    letterSpacing: 4,
    writingDirection: 'ltr',
  },
  steps: {
    gap: Spacing.x2,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.x2,
  },
  stepIndex: {
    width: Spacing.x6,
    height: Spacing.x6,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
  stepText: {
    flex: 1,
  },
  success: {
    alignItems: 'center',
    gap: Spacing.x3,
    paddingVertical: Spacing.x4,
  },
  successIcon: {
    width: Spacing.x14 + Spacing.x4,
    height: Spacing.x14 + Spacing.x4,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.successSoft,
  },
  phone: {
    writingDirection: 'ltr',
  },
});

export default styles;
