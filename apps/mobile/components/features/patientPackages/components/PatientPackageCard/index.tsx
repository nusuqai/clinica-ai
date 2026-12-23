import { View } from 'react-native';
import { t } from 'i18next';
import { Badge, Icon, PressableScale, Text } from '@/components/shared/ui';
import GLOBAL_STYLES from '@/constants/GlobalStyles';
import { formatDate, formatMoney } from '@/utils/format';
import { PP_PAYMENT_META, PP_STATUS_META } from '../../constants';
import BalanceLine from '../BalanceLine';
import { PatientPackageCardProps } from './types';
import styles from './styles';

/** A patient's package: validity, price, balances, payment and status. */
export default function PatientPackageCard({ pkg, onPress }: PatientPackageCardProps) {
  const status = PP_STATUS_META[pkg.status];
  const payment = PP_PAYMENT_META[pkg.paymentStatus];
  const isDiscounted = Number(pkg.pricePaid) !== Number(pkg.basePrice);
  const price = isDiscounted
    ? `${formatMoney(pkg.pricePaid)} (${t('PP_INSTEAD_OF', { price: formatMoney(pkg.basePrice) })})`
    : formatMoney(pkg.pricePaid);

  return (
    <PressableScale
      style={styles.card}
      onPress={onPress}
      hasHaptics={false}
      pressedScale={0.985}
      accessibilityRole="button"
      accessibilityLabel={pkg.name}
    >
      <View style={styles.head}>
        <View style={styles.title}>
          <Text variant="md" fontFamily="font700" autoTranslate={false} numberOfLines={2}>
            {pkg.name}
          </Text>
          <Text variant="xsm" color="caption" autoTranslate={false}>
            {`${t('PP_VALID_UNTIL', { date: formatDate(pkg.expiresAt) })} · ${pkg.branchName}`}
          </Text>
        </View>
        <View style={GLOBAL_STYLES.flipInArabic}>
          <Icon name="chevronRight" size={18} color="caption" />
        </View>
      </View>

      <View style={styles.badges}>
        <Badge label={status.label} tone={status.tone} size="sm" />
        <Badge label={payment.label} tone={payment.tone} size="sm" />
        {pkg.source === 'OFFER' && (
          <Badge label="PP_OFFER_GIFT" tone="info" icon="gift" size="sm" />
        )}
      </View>

      <Text variant="sm" color="body" autoTranslate={false}>
        {`${price} · ${t('PP_PURCHASED_ON', { date: formatDate(pkg.purchasedAt) })}`}
      </Text>

      {!!pkg.balances.length && (
        <View style={styles.balances}>
          {pkg.balances.map((balance) => (
            <BalanceLine key={balance.id} balance={balance} />
          ))}
        </View>
      )}
    </PressableScale>
  );
}
