import { useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { t } from 'i18next';
import {
  useCancelPatientPackageMutation,
  useConfirmPackagePaymentMutation,
  useGetPatientPackageQuery,
} from '@/apis/services/patientPackages';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Button, EmptyState, Icon, ListSkeleton, QueryState, Text } from '@/components/shared/ui';
import { SectionCard, showConfirm } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import showSuccessMsg from '@/utils/showSuccessMsg';
import AdjustBalancePanel from '../../components/AdjustBalancePanel';
import BalanceLine from '../../components/BalanceLine';
import ExtendPackagePanel from '../../components/ExtendPackagePanel';
import LedgerRow from '../../components/LedgerRow';
import PackageSummaryCard from '../../components/PackageSummaryCard';
import styles from './styles';

type Panel = 'adjust' | 'extend' | null;

/** `/patient-packages/[id]`: summary, balances, ledger and staff actions. */
export default function PatientPackageDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useSession();
  const { data: pkg, isLoading, isError, refetch } = useGetPatientPackageQuery(id);
  const [confirmPayment, { isLoading: isConfirming }] = useConfirmPackagePaymentMutation();
  const [cancelPackage] = useCancelPatientPackageMutation();
  const [panel, setPanel] = useState<Panel>(null);

  const canManage = can('patient_packages') && !!pkg && pkg.status !== 'CANCELLED';

  const onConfirmPayment = async () => {
    if (!pkg) return;
    try {
      await confirmPayment({ id: pkg.id, patientId: pkg.patientId }).unwrap();
      showSuccessMsg({ msg: t('PP_PAYMENT_CONFIRMED') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const onCancel = async () => {
    if (!pkg) return;
    const { confirmed, reason } = await showConfirm({
      title: 'PP_CANCEL_TITLE',
      description: 'PP_CANCEL_DESCRIPTION',
      confirmTitle: 'PP_CANCEL_PACKAGE',
      isDestructive: true,
      reason: { label: 'PP_REASON', placeholder: 'PP_REASON_PLACEHOLDER', isRequired: true },
    });
    if (!confirmed || !reason?.trim()) return;
    try {
      await cancelPackage({
        id: pkg.id,
        patientId: pkg.patientId,
        body: { reason: reason.trim() },
      }).unwrap();
      showSuccessMsg({ msg: t('PP_CANCELLED') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <ScreenWrapper variant="main" isScrollable>
      <Stack.Screen options={{ title: pkg?.name }} />
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<ListSkeleton rows={5} variant="row" hasAvatar={false} />}
      >
        {!!pkg && (
          <View style={styles.content}>
            <PackageSummaryCard pkg={pkg} />

            {canManage && (
              <View style={styles.actions}>
                {pkg.paymentStatus === 'UNPAID' && (
                  <Button
                    title="PP_CONFIRM_PAYMENT"
                    size="sm"
                    prefix={<Icon name="banknote" size={16} color="onAction" />}
                    isLoading={isConfirming}
                    onPress={() => onConfirmPayment()}
                  />
                )}
                {!!pkg.balances.length && (
                  <Button
                    title="PP_ADJUST_BALANCE"
                    size="sm"
                    variant="outlined"
                    prefix={<Icon name="arrowUpDown" size={16} color="action" />}
                    onPress={() => setPanel(panel === 'adjust' ? null : 'adjust')}
                  />
                )}
                <Button
                  title="PP_EXTEND"
                  size="sm"
                  variant="outlined"
                  prefix={<Icon name="calendarPlus" size={16} color="action" />}
                  onPress={() => setPanel(panel === 'extend' ? null : 'extend')}
                />
                <Button
                  title="PP_CANCEL_PACKAGE"
                  size="sm"
                  variant="ghost"
                  prefix={<Icon name="ban" size={16} color="danger" />}
                  onPress={() => onCancel()}
                />
              </View>
            )}

            {canManage && panel === 'adjust' && (
              <AdjustBalancePanel pkg={pkg} onClose={() => setPanel(null)} />
            )}
            {canManage && panel === 'extend' && (
              <ExtendPackagePanel pkg={pkg} onClose={() => setPanel(null)} />
            )}

            <SectionCard title="PP_BALANCES">
              {pkg.balances.length ? (
                <View style={styles.balances}>
                  {pkg.balances.map((balance) => (
                    <BalanceLine key={balance.id} balance={balance} />
                  ))}
                </View>
              ) : (
                <EmptyState icon="package" title="PP_NO_BALANCES" isCompact />
              )}
            </SectionCard>

            <SectionCard title="PP_LEDGER">
              {pkg.ledger.length ? (
                pkg.ledger.map((entry) => <LedgerRow key={entry.id} entry={entry} />)
              ) : (
                <Text variant="sm" color="caption">
                  PP_LEDGER_EMPTY
                </Text>
              )}
            </SectionCard>
          </View>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
