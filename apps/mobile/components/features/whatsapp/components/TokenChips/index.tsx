import { TouchableOpacity, View } from 'react-native';
import { t } from 'i18next';
import { Icon, Text } from '@/components/shared/ui';
import { TokenChipsProps } from './types';
import styles from './styles';

/** Placeholder chips; tapping one inserts its `{{token}}` into the message. */
export default function TokenChips({ tokens, onInsert }: TokenChipsProps) {
  if (!tokens.length) return null;

  return (
    <View style={styles.container}>
      <Text variant="xsm" color="caption">
        WA_TOKENS_HINT
      </Text>
      <View style={styles.chips}>
        {tokens.map((token) => (
          <TouchableOpacity
            key={token.token}
            style={styles.chip}
            onPress={() => onInsert(token.token)}
            accessibilityRole="button"
            accessibilityLabel={`${t('WA_INSERT_TOKEN')}: ${token.label}`}
          >
            <Icon name="plus" size={12} color="action" />
            <Text variant="xsm" color="primary" autoTranslate={false}>
              {token.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
