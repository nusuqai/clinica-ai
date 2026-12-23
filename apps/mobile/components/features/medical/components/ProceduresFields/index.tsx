import { View } from 'react-native';
import { t } from 'i18next';
import { Button, FormDropDown, FormInput, Icon, Text } from '@/components/shared/ui';
import { PROCEDURE_KINDS, PROCEDURE_KIND_LABELS } from '../../constants';
import { EMPTY_PROCEDURE } from '../../hooks/useTreatmentRecordForm';
import RepeatRow from '../RepeatRow';
import { ProceduresFieldsProps } from './types';
import styles from './styles';

/** Repeating procedure rows: kind, name, cost, note. */
export default function ProceduresFields({ control, fieldArray }: ProceduresFieldsProps) {
  const kindOptions = PROCEDURE_KINDS.map((kind) => ({
    label: t(PROCEDURE_KIND_LABELS[kind]),
    value: kind,
  }));

  return (
    <View style={styles.list}>
      {!fieldArray.fields.length && (
        <Text variant="sm" color="caption">
          MED_NO_PROCEDURES_YET
        </Text>
      )}
      {fieldArray.fields.map((field, index) => (
        <RepeatRow
          key={field.id}
          title={t('MED_PROCEDURE_N', { n: index + 1 })}
          onRemove={() => fieldArray.remove(index)}
        >
          <FormDropDown
            control={control}
            name={`procedures.${index}.kind`}
            InputLabel="MED_PROCEDURE_KIND"
            data={kindOptions}
          />
          <FormInput
            control={control}
            name={`procedures.${index}.name`}
            label="MED_PROCEDURE_NAME"
            placeholder="MED_PROCEDURE_NAME_PLACEHOLDER"
            rules={{ required: 'FIELD_REQUIRED' }}
          />
          <FormInput
            control={control}
            name={`procedures.${index}.cost`}
            label="MED_PROCEDURE_COST"
            placeholder="PRICE"
            keyboardType="decimal-pad"
            isOptional
          />
          <FormInput
            control={control}
            name={`procedures.${index}.note`}
            label="NOTES"
            placeholder="TYPE_HERE"
            isOptional
          />
        </RepeatRow>
      ))}
      <View style={styles.add}>
        <Button
          size="sm"
          variant="outlined"
          title="MED_ADD_PROCEDURE"
          prefix={<Icon name="plus" size={16} color="primary" />}
          onPress={() => fieldArray.append({ ...EMPTY_PROCEDURE })}
        />
      </View>
    </View>
  );
}
