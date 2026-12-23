import { View } from 'react-native';
import { t } from 'i18next';
import { Button, FormInput, Icon, Text } from '@/components/shared/ui';
import { EMPTY_PRESCRIPTION } from '../../hooks/useTreatmentRecordForm';
import RepeatRow from '../RepeatRow';
import { PrescriptionsFieldsProps } from './types';
import styles from './styles';

/** Repeating prescription rows (الروشتة): drug, dose, frequency, days, instructions. */
export default function PrescriptionsFields({ control, fieldArray }: PrescriptionsFieldsProps) {
  return (
    <View style={styles.list}>
      {!fieldArray.fields.length && (
        <Text variant="sm" color="caption">
          MED_NO_PRESCRIPTIONS_YET
        </Text>
      )}
      {fieldArray.fields.map((field, index) => (
        <RepeatRow
          key={field.id}
          title={t('MED_PRESCRIPTION_N', { n: index + 1 })}
          onRemove={() => fieldArray.remove(index)}
        >
          <FormInput
            control={control}
            name={`prescriptions.${index}.drugName`}
            label="MED_DRUG_NAME"
            placeholder="MED_DRUG_NAME_PLACEHOLDER"
            rules={{ required: 'FIELD_REQUIRED' }}
          />
          <FormInput
            control={control}
            name={`prescriptions.${index}.dose`}
            label="MED_DOSE"
            placeholder="MED_DOSE_PLACEHOLDER"
            isOptional
          />
          <FormInput
            control={control}
            name={`prescriptions.${index}.frequency`}
            label="MED_FREQUENCY"
            placeholder="MED_FREQUENCY_PLACEHOLDER"
            isOptional
          />
          <FormInput
            control={control}
            name={`prescriptions.${index}.durationDays`}
            label="MED_DURATION"
            placeholder="DAYS"
            keyboardType="number-pad"
            isOptional
          />
          <FormInput
            control={control}
            name={`prescriptions.${index}.instructions`}
            label="MED_INSTRUCTIONS"
            placeholder="MED_INSTRUCTIONS_PLACEHOLDER"
            isOptional
          />
        </RepeatRow>
      ))}
      <View style={styles.add}>
        <Button
          size="sm"
          variant="outlined"
          title="MED_ADD_PRESCRIPTION"
          prefix={<Icon name="plus" size={16} color="primary" />}
          onPress={() => fieldArray.append({ ...EMPTY_PRESCRIPTION })}
        />
      </View>
    </View>
  );
}
