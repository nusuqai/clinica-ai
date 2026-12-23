import { View } from 'react-native';
import { t } from 'i18next';
import { Badge, Button, Icon, IconButton, Text } from '@/components/shared/ui';
import { formatDate } from '@/utils/format';
import { CONNECTION_STATUS_META } from '../../meta';
import HistorySyncPanel from '../HistorySyncPanel';
import { NumberCardProps } from './types';
import styles from './styles';

/** A clinic WhatsApp number: phone, owner, status, primary flag, history import. */
export default function NumberCard({ number, onMore, onRelink, note }: NumberCardProps) {
  const status = CONNECTION_STATUS_META[number.status];
  const owner = number.branchName ?? t('WA_OWNER_CLINIC');
  const isWeb = number.provider === 'EVOLUTION';
  const canRelink = !!onRelink && number.status !== 'CONNECTED';

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconChip}>
          <Icon name={isWeb ? 'smartphone' : 'shieldCheck'} size={20} color="success" />
        </View>
        <View style={styles.headerText}>
          <Text variant="md" fontFamily="font700" autoTranslate={false} style={styles.phone}>
            {number.phone ?? t('WA_NO_PHONE_YET')}
          </Text>
          <Text variant="xsm" color="caption" autoTranslate={false}>
            {`${t('WA_OWNER')}: ${owner}`}
          </Text>
          <View style={styles.badges}>
            <Badge label={status.label} tone={status.tone} icon={status.icon} />
            {number.isPrimary && <Badge label="WA_PRIMARY" tone="primary" icon="star" />}
          </View>
          {number.status === 'UNLINKED' && !!number.unlinkedAt && (
            <Text variant="xsm" color="caption" autoTranslate={false}>
              {`${t('WA_UNLINKED_AT')}: ${formatDate(number.unlinkedAt)}`}
            </Text>
          )}
        </View>
        {!!onMore && (
          <IconButton icon="ellipsisVertical" accessibilityLabel="MORE_ACTIONS" onPress={onMore} />
        )}
      </View>

      {!!note && (
        <Text variant="xsm" color="caption">
          {note}
        </Text>
      )}

      {canRelink && (
        <Button
          title="WA_RELINK"
          size="sm"
          prefix={<Icon name="qrCode" size={16} color="onAction" />}
          onPress={onRelink}
        />
      )}

      {isWeb && number.status === 'CONNECTED' && (
        <HistorySyncPanel numberId={number.id} initial={number.historySync} />
      )}
    </View>
  );
}
