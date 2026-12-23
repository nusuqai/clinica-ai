import { View } from 'react-native';
import { t } from 'i18next';
import { Text } from '@/components/shared/ui';
import { formatDateTime } from '@/utils/format';
import { PP_LEDGER_TYPE_LABEL } from '../../constants';
import { LedgerRowProps } from './types';
import styles from './styles';

/** One movement in the package ledger: type, signed quantity, note, author and date. */
export default function LedgerRow({ entry }: LedgerRowProps) {
  const sign = entry.quantity > 0 ? '+' : '';
  const meta = [entry.createdByName, formatDateTime(entry.createdAt)].filter(Boolean).join(' · ');

  return (
    <View style={styles.row} accessible accessibilityLabel={t(PP_LEDGER_TYPE_LABEL[entry.type])}>
      <View style={styles.body}>
        <Text variant="sm" fontFamily="font700">
          {PP_LEDGER_TYPE_LABEL[entry.type]}
        </Text>
        {!!entry.balanceLabel && (
          <Text variant="xsm" color="body" autoTranslate={false}>
            {entry.balanceLabel}
          </Text>
        )}
        {!!entry.note && (
          <Text variant="xsm" color="body" autoTranslate={false}>
            {entry.note}
          </Text>
        )}
        <Text variant="xsm" color="caption" autoTranslate={false}>
          {meta}
        </Text>
      </View>
      {entry.quantity !== 0 && (
        <Text
          variant="md"
          fontFamily="font700"
          color={entry.quantity > 0 ? 'success' : 'danger'}
          autoTranslate={false}
          style={styles.quantity}
        >
          {`${sign}${entry.quantity}`}
        </Text>
      )}
    </View>
  );
}
