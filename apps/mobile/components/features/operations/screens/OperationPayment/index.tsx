import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import dayjs from 'dayjs';
import { t } from 'i18next';
import { PaymentMethod } from '@/apis/@types/common';
import { useAddOperationPaymentMutation } from '@/apis/services/operations';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  DateField,
  EmptyState,
  FormDropDown,
  FormInput,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { PAYMENT_METHOD_LABELS } from '../../constants';
import styles from './styles';

interface PaymentFormValues {
  amount: string;
  method: PaymentMethod | '';
  paidAt: string | null;
  note: string;
}

/** "تسجيل دفعة" for a case. */
export default function OperationPayment() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useSession();
  const [addPayment, { isLoading }] = useAddOperationPaymentMutation();
  const { control, handleSubmit } = useForm<PaymentFormValues>({
    defaultValues: { amount: '', method: '', paidAt: dayjs().format('YYYY-MM-DD'), note: '' },
  });

  const methodOptions = (Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => ({
    label: t(PAYMENT_METHOD_LABELS[method]),
    value: method,
  }));

  const submit = handleSubmit(async (values) => {
    try {
      await addPayment({
        id,
        body: {
          amount: values.amount.trim(),
          method: values.method || undefined,
          paidAt: values.paidAt ?? undefined,
          note: values.note.trim() || undefined,
        },
      }).unwrap();
      showSuccessMsg({ msg: t('OPS_PAYMENT_ADDED') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  if (!can('operations')) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="lock"
          title="OPS_NO_ACCESS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <View style={styles.sections}>
        <SectionCard>
          <View style={styles.fields}>
            <FormInput
              control={control}
              name="amount"
              label="OPS_PAYMENT_AMOUNT"
              placeholder="OPS_PRICE_PLACEHOLDER"
              isPlaceholderDotsHidden
              keyboardType="decimal-pad"
              rules={{
                required: 'FIELD_REQUIRED',
                validate: (value: string) => Number(value) > 0 || 'OPS_INVALID_AMOUNT',
              }}
              suffix={
                <Text variant="sm" color="caption">
                  CURRENCY_SHORT
                </Text>
              }
            />
            <FormDropDown
              control={control}
              name="method"
              data={methodOptions}
              InputLabel="OPS_PAYMENT_METHOD"
              InputPlaceholder="OPS_PAYMENT_METHOD_PLACEHOLDER"
            />
            <Controller
              control={control}
              name="paidAt"
              render={({ field: { value, onChange } }) => (
                <DateField
                  mode="date"
                  label="OPS_PAYMENT_DATE"
                  value={value}
                  onChange={onChange}
                  maximumDate={new Date()}
                />
              )}
            />
            <FormInput
              control={control}
              name="note"
              label="NOTES"
              placeholder="OPS_PAYMENT_NOTE_PLACEHOLDER"
              isOptional
            />
          </View>
        </SectionCard>
        <Button title="OPS_ADD_PAYMENT" onPress={() => submit()} isLoading={isLoading} />
      </View>
    </ScreenWrapper>
  );
}
