import { View } from 'react-native';
import Text from '@/components/shared/ui/Text/Base';
import Icon from '@/components/shared/ui/Icon';
import PressableScale from '@/components/shared/ui/PressableScale';
import GLOBAL_STYLES from '@/constants/GlobalStyles';
import { ListRowProps } from './types';
import styles from './styles';

/** The standard row for lists: leading, title/subtitle/meta, trailing, chevron. */
export default function ListRow({
  leading,
  title,
  subtitle,
  meta,
  trailing,
  footer,
  onPress,
  onLongPress,
  showChevron = !!onPress,
  autoTranslate = false,
  isCard = false,
}: ListRowProps) {
  return (
    <PressableScale
      style={[styles.row, isCard && styles.card]}
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={!onPress && !onLongPress}
      hasHaptics={false}
      pressedScale={0.985}
      accessibilityRole={onPress ? 'button' : undefined}
    >
      {leading}
      <View style={styles.body}>
        <Text variant="lg" numberOfLines={1} autoTranslate={autoTranslate}>
          {title}
        </Text>
        {!!subtitle && (
          <Text variant="sm" color="body" numberOfLines={2} autoTranslate={autoTranslate}>
            {subtitle}
          </Text>
        )}
        {!!meta && (
          <Text variant="xsm" color="caption" numberOfLines={1} autoTranslate={autoTranslate}>
            {meta}
          </Text>
        )}
        {footer}
      </View>
      {trailing}
      {showChevron && (
        <View style={GLOBAL_STYLES.flipInArabic}>
          <Icon name="chevronRight" size={18} color="caption" />
        </View>
      )}
    </PressableScale>
  );
}
