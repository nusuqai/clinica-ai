import { View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { t } from 'i18next';
import { useExtendPatientPackageMutation } from '@/apis/services/patientPackages';
import { Button, DateField, FormInput, Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { ExtendPackagePanelProps } from './types';
import styles from './styles';

interface ExtendFormValues {
  expiresAt: string | null;
  reason: string;
}

/** Move the last valid day, with a required reason. Extending an expired package reopens it. */
export default function ExtendPackagePanel({ pkg, onClose }: ExtendPackagePanelProps) {
  const [extendPackage, { isLoading }] = useExtendPatientPackageMutation();
  const { control, handleSubmit } = useForm<ExtendFormValues>({
    defaultValues: { expiresAt: pkg.expiresAt.slice(0, 10), reason: '' },
  });

  const submit = handleSubmit(async (values) => {
    if (!values.expiresAt) return;
    try {
      await extendPackage({
        id: pkg.id,
        patientId: pkg.patientId,
        body: { expiresAt: values.expiresAt, reason: values.reason.trim() },
      }).unwrap();
      showSuccessMsg({ msg: t('PP_EXTENDED') });
      onClose();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return (
    <SectionCard
      title="PP_EXTEND"
      subtitle={pkg.status === 'EXPIRED' ? 'PP_EXTEND_EXPIRED_HINT' : undefined}
    >
      <View style={styles.fields}>
        <Controller
          control={control}
          name="expiresAt"
          rules={{ validate: (value) => !!value || 'FIELD_REQUIRED' }}
          render={({ field: { value, onChange }, fieldState }) => (
            <DateField
              label="PP_NEW_LAST_DAY"
              placeholder="PICK_DATE"
              value={value}
              onChange={onChange}
              error={fieldState.error?.message}
              minimumDate={new Date()}
            />
          )}
        />
        <Text variant="xsm" color="caption">
          PP_EXTEND_HINT
        </Text>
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
