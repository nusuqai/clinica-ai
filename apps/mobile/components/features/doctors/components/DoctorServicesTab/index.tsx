import { Fragment, useMemo, useState } from 'react';
import { View } from 'react-native';
import { t } from 'i18next';
import { ID } from '@/apis/@types/common';
import {
  useGetDoctorServicesQuery,
  useUpdateDoctorServicesMutation,
} from '@/apis/services/doctors';
import { useGetServiceOptionsQuery } from '@/apis/services/lookups';
import {
  Button,
  EmptyState,
  Icon,
  Input,
  ListSkeleton,
  QueryState,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { formatMoney } from '@/utils/format';
import showSuccessMsg from '@/utils/showSuccessMsg';
import CheckRow from '../CheckRow';
import { DoctorServicesTabProps } from './types';
import styles from './styles';

/** Selected services with their per-doctor overrides (text, as typed). */
type Draft = Record<ID, { price: string; durationMin: string }>;

/** "Services" tab: which clinic services the doctor provides, with optional price / duration. */
export default function DoctorServicesTab({ doctorId, canEdit = true }: DoctorServicesTabProps) {
  const servicesQuery = useGetServiceOptionsQuery();
  const doctorServicesQuery = useGetDoctorServicesQuery(doctorId);
  const [updateServices, { isLoading: isSaving }] = useUpdateDoctorServicesMutation();
  const [draft, setDraft] = useState<Draft | null>(null);

  const saved = useMemo<Draft>(
    () =>
      Object.fromEntries(
        (doctorServicesQuery.data ?? []).map((service) => [
          service.serviceId,
          {
            price: service.price ?? '',
            durationMin: service.durationMin !== null ? String(service.durationMin) : '',
          },
        ])
      ),
    [doctorServicesQuery.data]
  );
  const current = draft ?? saved;
  const selectedCount = Object.keys(current).length;

  const toggle = (serviceId: ID) => {
    if (!canEdit) return;
    const next = { ...current };
    if (next[serviceId]) delete next[serviceId];
    else next[serviceId] = { price: '', durationMin: '' };
    setDraft(next);
  };

  const setOverride = (serviceId: ID, field: 'price' | 'durationMin', value: string) =>
    setDraft({ ...current, [serviceId]: { ...current[serviceId], [field]: value } });

  const save = async () => {
    try {
      await updateServices({
        doctorId,
        body: {
          services: Object.entries(current).map(([serviceId, values]) => {
            const duration = parseInt(values.durationMin, 10);
            return {
              serviceId,
              price: values.price.trim() || null,
              durationMin: Number.isNaN(duration) ? null : duration,
            };
          }),
        },
      }).unwrap();
      setDraft(null);
      showSuccessMsg({ msg: t('DOCTORS_SERVICES_SAVED') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const services = servicesQuery.data ?? [];

  return (
    <QueryState
      isLoading={servicesQuery.isLoading || doctorServicesQuery.isLoading}
      isError={servicesQuery.isError || doctorServicesQuery.isError}
      onRetry={() => {
        servicesQuery.refetch();
        doctorServicesQuery.refetch();
      }}
      isEmpty={!services.length}
      loading={<ListSkeleton rows={4} variant="row" hasAvatar={false} />}
      empty={
        <EmptyState
          icon="stethoscope"
          title="DOCTORS_NO_CLINIC_SERVICES"
          description="DOCTORS_NO_CLINIC_SERVICES_DESCRIPTION"
          isCompact
        />
      }
    >
      <View style={styles.container}>
        {selectedCount === 0 && (
          <View style={styles.warning}>
            <Icon name="circleAlert" size={16} color="warning" />
            <Text variant="sm" color="warning" style={styles.warningText}>
              DOCTORS_NO_SERVICES_WARNING
            </Text>
          </View>
        )}

        <SectionCard title="DOCTORS_SERVICES_TITLE" subtitle="DOCTORS_SERVICES_SUBTITLE">
          {services.map((service, index) => {
            const override = current[service.id];
            const defaults = [
              service.price !== null ? formatMoney(service.price) : null,
              service.durationMin ? `${service.durationMin} ${t('MINUTES_SHORT')}` : null,
            ]
              .filter(Boolean)
              .join(' · ');
            return (
              <Fragment key={service.id}>
                {index > 0 && <View style={styles.divider} />}
                <CheckRow
                  label={service.name}
                  description={[service.categoryName, defaults].filter(Boolean).join(' · ')}
                  checked={!!override}
                  onToggle={() => toggle(service.id)}
                >
                  {!!override && (
                    <View style={styles.overrides}>
                      <View style={styles.overrideField}>
                        <Input
                          label="DOCTORS_PRICE_OVERRIDE"
                          placeholder={service.price ?? 'PRICE'}
                          isPlaceholderDotsHidden
                          keyboardType="decimal-pad"
                          value={override.price}
                          editable={canEdit}
                          onChange={(value) => setOverride(service.id, 'price', value)}
                        />
                      </View>
                      <View style={styles.overrideField}>
                        <Input
                          label="DURATION_MINUTES"
                          placeholder={
                            service.durationMin ? String(service.durationMin) : 'MINUTES_SHORT'
                          }
                          isPlaceholderDotsHidden
                          keyboardType="number-pad"
                          value={override.durationMin}
                          editable={canEdit}
                          onChange={(value) => setOverride(service.id, 'durationMin', value)}
                        />
                      </View>
                    </View>
                  )}
                </CheckRow>
              </Fragment>
            );
          })}
        </SectionCard>

        {canEdit && (
          <Button
            title="DOCTORS_SAVE_SERVICES"
            onPress={() => save()}
            isLoading={isSaving}
            disabled={!draft}
          />
        )}
      </View>
    </QueryState>
  );
}
