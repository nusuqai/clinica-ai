import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '@/components/shared/ui/Text/Base';
import Icon from '@/components/shared/ui/Icon';
import PressableScale from '@/components/shared/ui/PressableScale';
import METRICS from '@/constants/Metrics';
import Spacing from '@/constants/Spacing';
import { FABProps } from './types';
import styles from './styles';

/** Floating primary action ("New appointment") at the bottom end of the screen. */
export default function FAB({ label, icon = 'plus', onPress, isAboveTabBar = false }: FABProps) {
  const insets = useSafeAreaInsets();
  const bottom = (isAboveTabBar ? METRICS.tabBarClearance : Spacing.x4) + insets.bottom;

  return (
    <PressableScale
      style={[styles.fab, !!label && styles.extended, { bottom }]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <Icon name={icon} size={22} color="onAction" />
      {!!label && (
        <Text variant="md" fontFamily="font700" color="onAction">
          {label}
        </Text>
      )}
    </PressableScale>
  );
}
