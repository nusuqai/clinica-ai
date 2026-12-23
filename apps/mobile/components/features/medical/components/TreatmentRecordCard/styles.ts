import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import Radius from '@/constants/Radius';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  container: {
    gap: Spacing.x3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  field: {
    gap: 2,
  },
  group: {
    gap: Spacing.x2,
  },
  line: {
    gap: 2,
    padding: Spacing.x3,
    borderRadius: Radius.sm,
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  lineTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
  },
  lineTitle: {
    flex: 1,
  },
  attachment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    minHeight: Spacing.x11,
  },
  attachmentName: {
    flex: 1,
  },
  followUp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.x2,
    alignSelf: 'flex-start',
    paddingVertical: Spacing.x1,
    paddingHorizontal: Spacing.x3,
    borderRadius: Radius.pill,
    backgroundColor: COLORS[theme].Surface.infoSoft,
  },
});

export default styles;
