import { TouchableOpacity, View } from 'react-native';
import { t } from 'i18next';
import Icon from '@/components/shared/ui/Icon';
import GLOBAL_STYLES from '@/constants/GlobalStyles';
import { IconButtonProps } from './types';
import styles from './styles';

/** Round icon-only button: header actions, row menus (⋮), toolbar buttons. */
export default function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  tone = 'default',
  isDirectional = false,
  disabled,
}: IconButtonProps) {
  const color = tone === 'danger' ? 'danger' : tone === 'primary' ? 'onAction' : 'primary';

  return (
    <TouchableOpacity
      style={[styles.button, tone === 'primary' && styles.primary, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ? t(accessibilityLabel) : undefined}
    >
      <View style={isDirectional ? GLOBAL_STYLES.flipInArabic : undefined}>
        <Icon name={icon} size={20} color={color} />
      </View>
    </TouchableOpacity>
  );
}
