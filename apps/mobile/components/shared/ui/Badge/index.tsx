import { View } from 'react-native';
import Text from '@/components/shared/ui/Text/Base';
import Icon from '@/components/shared/ui/Icon';
import { BadgeProps } from './types';
import styles, { TONE_STYLES } from './styles';

/** Small status pill: "Confirmed", "Active", "2 left"... */
export default function Badge({
  label,
  tone = 'neutral',
  icon,
  autoTranslate = true,
  size = 'sm',
}: BadgeProps) {
  const toneStyle = TONE_STYLES[tone];

  return (
    <View style={[styles.badge, size === 'md' && styles.badgeMd, toneStyle.container]}>
      {!!icon && <Icon name={icon} size={12} color={toneStyle.icon} />}
      <Text
        variant={size === 'md' ? 'sm' : 'xsm'}
        color={toneStyle.text}
        autoTranslate={autoTranslate}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}
