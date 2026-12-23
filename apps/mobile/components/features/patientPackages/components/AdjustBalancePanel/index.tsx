import { useMemo } from 'react';
import { View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { t } from 'i18next';
import { BalanceAdjustDirection } from '@/apis/services/patientPackages/types';
import { useAdjustPackageBalanceMutation } from '@/apis/services/patientPackages';
import { Button, FormDropDown, FormInput, SegmentedControl } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { balanceSummary } from '../../utils';
import { AdjustBalancePanelProps } from './types';
import styles from './styles';

interface AdjustFormValues {
  balanceId: string;
  direction: BalanceAdjustDirection;
  quantity: string;
  reason: string;
}

const DIRECTION_OPTIONS: { value: BalanceAdjustDirection; label: string }[] = [
  { value: 'ADD', label: 'PP_ADJUST_ADD' },
  { value: 'REMOVE', label: 'PP_ADJUST_REMOVE' },
];

/** Add to or take from one balance line, with a required reason (logged in the ledger). */
export default function AdjustBalancePanel({ pkg, onClose }: AdjustBalancePanelProps) {
  const [adjustBalance, { isLoading }] = useAdjustPackageBalanceMutation();
  const { control, handleSubmit } = useForm<AdjustFormValues>({
    defaultValues: {
      balanceId: pkg.balances[0]?.id ?? '',
      direction: 'ADD',
      quantity: '',
      reason: '',
    },
  });

  const balanceOptions = useMemo(
    () =>
      pkg.balances.map((balance) => ({
        value: balance.id,
        label: `${balance.label} · ${balanceSummary(balance)}`,
      })),
    [pkg.balances]
  );

  const submit = handleSubmit(async (values) => {
    try {
      await adjustBalance({
        id: pkg.id,
        patientId: pkg.patientId,
        body: {
          balanceId: values.balanceId,
          direction: values.direction,
          quantity: Number(values.quantity),
          reason: values.reason.trim(),
        },
      }).unwrap();
      showSuccessMsg({ msg: t('PP_BALANCE_ADJUSTED') });
      onClose();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return (
    <SectionCard title="PP_ADJUST_BALANCE">
      <View style={styles.fields}>
        <FormDropDown
          control={control}
          name="balanceId"
          data={balanceOptions}
          InputLabel="PP_BALANCE_LINE"
          requiredMessage="FIELD_REQUIRED"
        />
        <Controller
          control={control}
          name="direction"
          render={({ field: { value, onChange } }) => (
            <SegmentedControl options={DIRECTION_OPTIONS} value={value} onChange={onChange} />
          )}
        />
        <FormInput
          control={control}
          name="quantity"
          label="QUANTITY"
          placeholder="PP_QUANTITY_PLACEHOLDER"
          keyboardType="number-pad"
          rules={{
            validate: (value: string) => {
              const number = Number(value);
              return (Number.isInteger(number) && number > 0) || 'PP_QUANTITY_INVALID';
            },
          }}
        />
        <FormInput
          control={control}
          name="reason"
          label="PP_REASON"
          placeholder="PP_REASON_PLACEHOLDER"
          multiline
          inputStyle={styles.multiline}
          rules={{ validate: (value: string) => !!value.trim() || 'FIELD_REQUIRED' }}
        />
        <View style={styles.actions}>
          <View style={styles.grow}>
            <Button title="SAVE" onPress={() => submit()} isLoading={isLoading} isFullWidth />
          </View>
          <View style={styles.grow}>
            <Button title="CANCEL" variant="outlined" onPress={onClose} isFullWidth />
          </View>
        </View>
      </View>
    </SectionCard>
  );
}
