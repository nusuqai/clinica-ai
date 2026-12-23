import { View } from 'react-native';
import { t } from 'i18next';
import { Badge, InfoRow, Text } from '@/components/shared/ui';
import { formatDate, formatMoney } from '@/utils/format';
import { PP_PAYMENT_META, PP_STATUS_META } from '../../constants';
import { PackageSummaryCardProps } from './types';
import styles from './styles';

/** Header of the package detail: name, state badges, patient, branch, dates and price. */
export default function PackageSummaryCard({ pkg }: PackageSummaryCardProps) {
  const status = PP_STATUS_META[pkg.status];
  const payment = PP_PAYMENT_META[pkg.paymentStatus];
  const isDiscounted = Number(pkg.pricePaid) !== Number(pkg.basePrice);

  return (
    <View style={styles.card}>
      <Text variant="H3" autoTranslate={false} numberOfLines={2}>
        {pkg.name}
      </Text>
      <View style={styles.badges}>
        <Badge label={status.label} tone={status.tone} />
        <Badge label={payment.label} tone={payment.tone} />
        {pkg.source === 'OFFER' && <Badge label="PP_OFFER_GIFT" tone="info" icon="gift" />}
      </View>
      <View style={styles.info}>
        <InfoRow label="PATIENT" icon="user" value={pkg.patientName} />
        <InfoRow label="BRANCH" icon="mapPin" value={pkg.branchName} />
        <InfoRow label="PP_PURCHASED_AT" icon="calendarDays" value={formatDate(pkg.purchasedAt)} />
        <InfoRow label="PP_EXPIRES_AT" icon="hourglass" value={formatDate(pkg.expiresAt)} />
        <InfoRow
          label="PP_PRICE_PAID"
          icon="banknote"
          value={
            isDiscounted
              ? `${formatMoney(pkg.pricePaid)} (${t('PP_INSTEAD_OF', { price: formatMoney(pkg.basePrice) })})`
              : formatMoney(pkg.pricePaid)
          }
        />
        {!!pkg.paidAt && (
          <InfoRow label="PP_PAID_AT" icon="circleCheck" value={formatDate(pkg.paidAt)} />
        )}
      </View>
      {!!pkg.terms && <InfoRow label="PP_TERMS" value={pkg.terms} isStacked />}
    </View>
  );
}
