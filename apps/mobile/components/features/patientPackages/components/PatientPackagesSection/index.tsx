import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { useGetPatientPackagesQuery } from '@/apis/services/patientPackages';
import { Button, EmptyState, ListSkeleton, QueryState } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import { CLOSED_STATUSES } from '../../constants';
import PatientPackageCard from '../PatientPackageCard';
import { PatientPackagesSectionProps } from './types';
import styles from './styles';

/**
 * "الباقات" section of the patient file: open packages with their balances, a
 * toggle for finished ones, and "sell a package".
 */
export default function PatientPackagesSection({ patientId }: PatientPackagesSectionProps) {
  const router = useRouter();
  const { can } = useSession();
  const canManage = can('patient_packages');
  const { data, isLoading, isError, refetch } = useGetPatientPackagesQuery(patientId, {
    skip: !canManage,
  });
  const [isClosedShown, setIsClosedShown] = useState(false);

  const { open, closed } = useMemo(() => {
    const list = data ?? [];
    return {
      open: list.filter((pkg) => !CLOSED_STATUSES.includes(pkg.status)),
      closed: list.filter((pkg) => CLOSED_STATUSES.includes(pkg.status)),
    };
  }, [data]);

  if (!canManage) return null;

  const openDetail = (id: string) =>
    router.push({ pathname: '/patient-packages/[id]', params: { id } });

  return (
    <SectionCard
      title="PP_SECTION_TITLE"
      action={{
        title: 'PP_SELL_PACKAGE',
        icon: 'plus',
        onPress: () => router.push({ pathname: '/patient-packages/sell', params: { patientId } }),
      }}
    >
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        isCompact
        isEmpty={!open.length && !closed.length}
        empty={<EmptyState icon="package" title="PP_EMPTY" isCompact />}
        loading={<ListSkeleton rows={2} variant="row" hasAvatar={false} />}
      >
        <View style={styles.list}>
          {open.map((pkg) => (
            <PatientPackageCard key={pkg.id} pkg={pkg} onPress={() => openDetail(pkg.id)} />
          ))}
          {!open.length && <EmptyState icon="package" title="PP_NO_ACTIVE" isCompact />}
          {!!closed.length && (
            <Button
              variant="link"
              size="sm"
              title={t(isClosedShown ? 'PP_HIDE_CLOSED' : 'PP_SHOW_CLOSED', {
                count: closed.length,
              })}
              onPress={() => setIsClosedShown((value) => !value)}
            />
          )}
          {isClosedShown &&
            closed.map((pkg) => (
              <PatientPackageCard key={pkg.id} pkg={pkg} onPress={() => openDetail(pkg.id)} />
            ))}
        </View>
      </QueryState>
    </SectionCard>
  );
}
