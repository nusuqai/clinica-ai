import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  divider: {
    height: 1,
    backgroundColor: COLORS[theme].border.subtle,
  },
});

export default styles;
