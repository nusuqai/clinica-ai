import { View } from 'react-native';
import { useGetServiceOptionsQuery } from '@/apis/services/lookups';
import { EmptyState, ErrorState, ListSkeleton, Text } from '@/components/shared/ui';
import { formatDuration, formatMoney } from '@/utils/format';
import QuantityStepper from '../QuantityStepper';
import SelectableRow from '../SelectableRow';
import { BookingServicesStepProps } from './types';
import styles from './styles';

/** Step 3: one or more of the doctor's services, each with a quantity. */
export default function BookingServicesStep({ values, setValue }: BookingServicesStepProps) {
  const services = useGetServiceOptionsQuery(
    { doctorId: values.doctorId ?? undefined, bookableOnly: true },
    { skip: !values.doctorId }
  );

  const toggle = (serviceId: string) => {
    const isSelected = values.items.some((item) => item.serviceId === serviceId);
    setValue(
      'items',
      isSelected
        ? values.items.filter((item) => item.serviceId !== serviceId)
        : [...values.items, { serviceId, quantity: 1 }]
    );
    setValue('date', null);
    setValue('slotId', null);
  };

  const setQuantity = (serviceId: string, quantity: number) => {
    setValue(
      'items',
      values.items.map((item) => (item.serviceId === serviceId ? { ...item, quantity } : item))
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.group}>
        <Text variant="md" fontFamily="font600">
          APPT_CHOOSE_SERVICES
        </Text>
        <Text variant="sm" color="caption">
          APPT_CHOOSE_SERVICES_HINT
        </Text>
      </View>
      <View style={styles.group}>
        {services.isLoading ? (
          <ListSkeleton rows={4} variant="row" hasAvatar={false} />
        ) : services.isError ? (
          <ErrorState isCompact onRetry={services.refetch} />
        ) : services.data?.length ? (
          services.data.map((service) => {
            const line = values.items.find((item) => item.serviceId === service.id);
            const details = [
              service.categoryName,
              service.price ? formatMoney(service.price) : null,
              formatDuration(service.durationMin) || null,
            ]
              .filter(Boolean)
              .join(' · ');
            return (
              <SelectableRow
                key={service.id}
                isMulti
                title={service.name}
                subtitle={details || undefined}
                isSelected={!!line}
                onPress={() => toggle(service.id)}
              >
                {!!line && (
                  <QuantityStepper
                    value={line.quantity}
                    onChange={(quantity) => setQuantity(service.id, quantity)}
                  />
                )}
              </SelectableRow>
            );
          })
        ) : (
          <EmptyState isCompact icon="clipboardList" title="APPT_NO_DOCTOR_SERVICES" />
        )}
      </View>
    </View>
  );
}
