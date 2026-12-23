import { Fragment } from 'react';
import { View } from 'react-native';
import { t } from 'i18next';
import { AppointmentItem } from '@/apis/services/appointments/types';
import { useUpdateItemPriceMutation } from '@/apis/services/appointments';
import { Badge, Button, EmptyState, Text } from '@/components/shared/ui';
import { SectionCard, showInput } from '@/components/shared/wrappers';
import { formatMoney, formatNumber } from '@/utils/format';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { isOpenStatus } from '../../constants';
import { AppointmentItemsSectionProps } from './types';
import styles from './styles';

const PRE_CHECK_TONES = { PENDING: 'warning', APPROVED: 'success', DECLINED: 'danger' } as const;

/** The line's price: final total once completed, the booked total before. */
const linePrice = (item: AppointmentItem) => item.finalTotal ?? item.total;

/** Services booked for the visit, their prices and the total. */
export default function AppointmentItemsSection({ appointment }: AppointmentItemsSectionProps) {
  const [updatePrice] = useUpdateItemPriceMutation();
  const isFinal = appointment.status === 'COMPLETED' && appointment.finalTotal !== null;
  const total = isFinal ? appointment.finalTotal : appointment.estimatedTotal;
  const canEditPrice = isOpenStatus(appointment.status) || appointment.status === 'COMPLETED';

  const editPrice = async (item: AppointmentItem) => {
    const value = await showInput({
      title: 'APPT_SET_PRICE',
      label: 'APPT_FINAL_PRICE',
      initialValue: item.unitPrice ?? '',
      keyboardType: 'numeric',
      isRequired: true,
    });
    const price = Number(value);
    if (value === undefined || Number.isNaN(price) || price < 0) return;
    try {
      await updatePrice({ id: appointment.id, itemId: item.id, unitPrice: price }).unwrap();
      showSuccessMsg({ msg: t('APPT_PRICE_SAVED') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <SectionCard title="APPT_SERVICES_SECTION">
      {appointment.items.length ? (
        appointment.items.map((item, index) => {
          const price = linePrice(item);
          const quantity = item.finalQuantity ?? item.quantity;
          const hasDiscount =
            !!item.basePrice && !!item.unitPrice && Number(item.basePrice) > Number(item.unitPrice);
          const isAfterService = item.pricingType === 'AFTER_SERVICE';
          return (
            <Fragment key={item.id}>
              {index > 0 && <View style={styles.divider} />}
              <View style={styles.item}>
                <View style={styles.itemBody}>
                  <Text variant="md" fontFamily="font600" autoTranslate={false}>
                    {item.serviceName}
                  </Text>
                  {quantity > 1 || !!item.unitLabel ? (
                    <Text variant="sm" color="caption" autoTranslate={false}>
                      {`${t('QUANTITY')}: ${formatNumber(quantity)}${item.unitLabel ? ` ${item.unitLabel}` : ''}`}
                    </Text>
                  ) : null}
                  <View style={styles.badges}>
                    {!!item.patientPackageId && (
                      <Badge
                        icon="package"
                        tone="primary"
                        autoTranslate={false}
                        label={
                          item.packageName
                            ? t('APPT_FROM_PACKAGE_NAMED', { name: item.packageName })
                            : t('APPT_FROM_PACKAGE')
                        }
                      />
                    )}
                    {!!item.offerLabel && (
                      <Badge icon="tag" tone="info" autoTranslate={false} label={item.offerLabel} />
                    )}
                    {!!item.uncoveredQuantity && (
                      <Badge
                        tone="warning"
                        autoTranslate={false}
                        label={t('APPT_UNCOVERED', { n: item.uncoveredQuantity })}
                      />
                    )}
                    {item.isPreCheck && <Badge tone="info" label="APPT_PRE_CHECK" />}
                    {!!item.preCheckStatus && (
                      <Badge
                        tone={PRE_CHECK_TONES[item.preCheckStatus]}
                        label={`APPT_PRE_CHECK_${item.preCheckStatus}`}
                      />
                    )}
                  </View>
                  {!!item.preCheckNote && (
                    <Text variant="sm" color="caption" autoTranslate={false}>
                      {item.preCheckNote}
                    </Text>
                  )}
                  {isAfterService && canEditPrice && (
                    <View style={styles.priceAction}>
                      <Button
                        size="sm"
                        variant="link"
                        title={price ? 'APPT_EDIT_PRICE' : 'APPT_SET_PRICE'}
                        onPress={() => editPrice(item)}
                      />
                    </View>
                  )}
                </View>
                <View style={styles.price}>
                  {price ? (
                    <Text variant="md" fontFamily="font700" autoTranslate={false}>
                      {formatMoney(price)}
                    </Text>
                  ) : (
                    <Text variant="sm" color="caption">
                      {isAfterService ? 'APPT_PRICE_AFTER_SERVICE' : 'APPT_NO_PRICE'}
                    </Text>
                  )}
                  {hasDiscount && (
                    <Text variant="xsm" color="caption" autoTranslate={false} style={styles.struck}>
                      {formatMoney(Number(item.basePrice) * item.quantity)}
                    </Text>
                  )}
                </View>
              </View>
            </Fragment>
          );
        })
      ) : (
        <EmptyState isCompact icon="clipboardList" title="APPT_NO_SERVICES" />
      )}
      {!!total && (
        <View style={styles.totalRow}>
          <Text variant="md" color="body">
            {isFinal ? 'TOTAL' : 'APPT_ESTIMATED_TOTAL'}
          </Text>
          <Text variant="lg" fontFamily="font700" autoTranslate={false}>
            {formatMoney(total)}
          </Text>
        </View>
      )}
    </SectionCard>
  );
}
