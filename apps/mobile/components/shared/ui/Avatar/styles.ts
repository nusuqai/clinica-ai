import { StyleSheet } from 'react-native';
import { COLORS } from '@/constants/Colors';
import { theme } from '@/utils/getTheme';

const styles = StyleSheet.create({
  image: {
    backgroundColor: COLORS[theme].Surface.subtle,
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS[theme].Surface.actionSoft,
  },
});

export default styles;
