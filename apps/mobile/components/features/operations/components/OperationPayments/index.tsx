import { Fragment } from 'react';
import { View } from 'react-native';
import { t } from 'i18next';
import { EmptyState, Icon, Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { formatDate, formatMoney } from '@/utils/format';
import { PAYMENT_METHOD_LABELS } from '../../constants';
import { getRemaining } from '../../utils';
import { OperationPaymentsProps } from './types';
import styles from './styles';

/** Cost / paid / remaining totals and the list of recorded payments. */
export default function OperationPayments({ operation, onAddPayment }: OperationPaymentsProps) {
  const remaining = getRemaining(operation.price, operation.paidTotal);
  const totals = [
    { key: 'cost', label: 'OPS_COST', value: operation.price ? formatMoney(operation.price) : '—' },
    { key: 'paid', label: 'OPS_PAID', value: formatMoney(operation.paidTotal || 0) },
    {
      key: 'remaining',
      label: 'OPS_REMAINING',
      value: remaining === null ? '—' : formatMoney(remaining),
    },
  ];

  return (
    <SectionCard
      title="OPS_PAYMENTS_TITLE"
      action={
        onAddPayment ? { title: 'OPS_ADD_PAYMENT', icon: 'plus', onPress: onAddPayment } : undefined
      }
    >
      <View style={styles.totals}>
        {totals.map((total) => (
          <View key={total.key} style={styles.total}>
            <Text variant="xsm" color="caption">
              {total.label}
            </Text>
            <Text
              variant="md"
              fontFamily="font700"
              autoTranslate={false}
              color={total.key === 'remaining' && !!remaining ? 'warning' : 'heading'}
            >
              {total.value}
            </Text>
          </View>
        ))}
      </View>
      {operation.payments.length ? (
        operation.payments.map((payment, index) => (
          <Fragment key={payment.id}>
            {index > 0 && <View style={styles.divider} />}
            <View style={styles.payment}>
              <View style={styles.paymentIcon}>
                <Icon name="banknote" size={18} color="success" />
              </View>
              <View style={styles.flex}>
                <Text variant="md" fontFamily="font600" autoTranslate={false}>
                  {formatMoney(payment.amount)}
                </Text>
                <Text variant="xsm" color="caption" autoTranslate={false}>
                  {[
                    payment.method ? t(PAYMENT_METHOD_LABELS[payment.method]) : null,
                    formatDate(payment.paidAt),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
                {!!payment.note && (
                  <Text variant="sm" color="body" autoTranslate={false}>
                    {payment.note}
                  </Text>
                )}
              </View>
            </View>
          </Fragment>
        ))
      ) : (
        <EmptyState isCompact icon="wallet" title="OPS_PAYMENTS_EMPTY" />
      )}
    </SectionCard>
  );
}
