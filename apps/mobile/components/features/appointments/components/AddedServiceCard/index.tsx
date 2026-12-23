import { View } from 'react-native';
import { t } from 'i18next';
import { DropDown, IconButton, Input, Text } from '@/components/shared/ui';
import { addedServiceNeeds } from '../../hooks/useCompleteVisit';
import { AddedServiceCardProps } from './types';
import styles from './styles';

const NORMAL_PAYMENT = '_normal';

/** A service done during the visit that wasn't booked ("extra service"). */
export default function AddedServiceCard({
  item,
  options,
  service,
  onChange,
  onRemove,
  error,
}: AddedServiceCardProps) {
  const { needsQuantity, needsPrice } = addedServiceNeeds(service, item.patientPackageId);

  return (
    <View style={[styles.card, !!error && styles.cardError]}>
      <View style={styles.header}>
        <Text variant="md" fontFamily="font600">
          APPT_EXTRA_SERVICE
        </Text>
        <IconButton icon="trash2" tone="danger" accessibilityLabel="DELETE" onPress={onRemove} />
      </View>
      <DropDown
        InputPlaceholder="APPT_CHOOSE_SERVICE"
        data={options.map((option) => ({ label: option.name, value: option.id }))}
        inputValue={item.serviceId}
        onChange={(value) =>
          onChange({ serviceId: value ? String(value) : '', patientPackageId: '' })
        }
      />
      {!!service && service.packages.length > 0 && (
        <DropDown
          InputLabel="APPT_PAYMENT"
          data={[
            { label: t('APPT_NORMAL_PAYMENT'), value: NORMAL_PAYMENT },
            ...service.packages.map((pkg) => ({
              label: t('APPT_FROM_PACKAGE_BALANCE', { name: pkg.name, n: pkg.available }),
              value: pkg.patientPackageId,
            })),
          ]}
          inputValue={item.patientPackageId || NORMAL_PAYMENT}
          onChange={(value) =>
            onChange({
              patientPackageId: !value || value === NORMAL_PAYMENT ? '' : String(value),
            })
          }
        />
      )}
      {needsQuantity && (
        <Input
          label="APPT_USED_QUANTITY"
          placeholder="QUANTITY"
          keyboardType="decimal-pad"
          value={item.quantity}
          onChange={(quantity) => onChange({ quantity })}
          suffix={
            service?.unitLabel ? (
              <Text variant="sm" color="caption" autoTranslate={false}>
                {service.unitLabel}
              </Text>
            ) : null
          }
        />
      )}
      {needsPrice && (
        <Input
          label="APPT_FINAL_PRICE_REQUIRED"
          placeholder="PRICE"
          keyboardType="decimal-pad"
          value={item.price}
          onChange={(price) => onChange({ price })}
        />
      )}
      {!!error && (
        <Text variant="xsm" color="danger">
          {error}
        </Text>
      )}
    </View>
  );
}
