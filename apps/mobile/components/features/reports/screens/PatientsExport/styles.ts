import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  screen: {
    gap: Spacing.x4,
  },
  fields: {
    gap: Spacing.x4,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.x3,
  },
  half: {
    flex: 1,
  },
  patientBlock: {
    gap: Spacing.x2,
  },
  patientSearch: {
    gap: Spacing.x2,
  },
  selectedPatient: {
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: COLORS[theme].border.action,
    backgroundColor: COLORS[theme].Surface.actionSoft,
    paddingHorizontal: Spacing.x2,
  },
});

export default styles;
