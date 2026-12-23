import { View } from 'react-native';
import { t } from 'i18next';
import { PhoneEntry, PhoneType } from '@/apis/@types/common';
import { Button, Checkbox, DropDown, Icon, IconButton, Input, Text } from '@/components/shared/ui';
import { PhonesEditorProps } from './types';
import styles from './styles';

export const PHONE_TYPE_LABELS: Record<PhoneType, string> = {
  LANDLINE: 'BRANCH_PHONE_TYPE_LANDLINE',
  MOBILE: 'BRANCH_PHONE_TYPE_MOBILE',
  WHATSAPP: 'BRANCH_PHONE_TYPE_WHATSAPP',
};

const PHONE_TYPES: PhoneType[] = ['MOBILE', 'LANDLINE', 'WHATSAPP'];

/** Editable list of phone rows (type, number, label, primary). Used by branches and the clinic. */
export default function PhonesEditor({ value, onChange, error }: PhonesEditorProps) {
  const typeOptions = PHONE_TYPES.map((type) => ({
    label: t(PHONE_TYPE_LABELS[type]),
    value: type,
  }));

  const updateRow = (index: number, patch: Partial<PhoneEntry>) => {
    onChange(
      value.map((row, rowIndex) => {
        if (rowIndex === index) return { ...row, ...patch };
        // Only one primary number at a time.
        return patch.isPrimary ? { ...row, isPrimary: false } : row;
      })
    );
  };

  const addRow = () =>
    onChange([...value, { type: 'MOBILE', number: '', label: '', isPrimary: value.length === 0 }]);

  const removeRow = (index: number) => onChange(value.filter((_, rowIndex) => rowIndex !== index));

  return (
    <View style={styles.container}>
      {value.length === 0 && (
        <Text variant="sm" color="caption">
          BRANCH_NO_PHONES
        </Text>
      )}
      {value.map((row, index) => (
        <View key={row.id ?? `new-${index}`} style={styles.row}>
          <View style={styles.rowHeader}>
            <Text variant="sm" color="body" autoTranslate={false}>
              {`${t('PHONE')} ${index + 1}`}
            </Text>
            <IconButton
              icon="trash2"
              tone="danger"
              accessibilityLabel="DELETE"
              onPress={() => removeRow(index)}
            />
          </View>
          <DropDown
            data={typeOptions}
            inputValue={row.type}
            InputLabel="BRANCH_PHONE_TYPE"
            onChange={(next) => next && updateRow(index, { type: next as PhoneType })}
          />
          <Input
            label="BRANCH_PHONE_NUMBER"
            placeholder="PHONE_PLACEHOLDER"
            keyboardType="phone-pad"
            value={row.number}
            onChange={(text) => updateRow(index, { number: text })}
            inputStyle={styles.ltr}
            prefix={<Icon name="phone" size={18} color="caption" />}
          />
          <Input
            label="BRANCH_PHONE_LABEL"
            placeholder="BRANCH_PHONE_LABEL_PLACEHOLDER"
            isOptional
            value={row.label ?? ''}
            onChange={(text) => updateRow(index, { label: text })}
          />
          <Checkbox
            checked={row.isPrimary}
            label="BRANCH_PHONE_PRIMARY"
            onPress={() => updateRow(index, { isPrimary: !row.isPrimary })}
          />
        </View>
      ))}
      {!!error && (
        <Text variant="xsm" color="danger">
          {error}
        </Text>
      )}
      <Button
        title="BRANCH_ADD_PHONE"
        variant="outlined"
        size="sm"
        prefix={<Icon name="plus" size={16} color="primary" />}
        onPress={() => addRow()}
      />
    </View>
  );
}

/** True when every row has a number (empty rows block saving). */
export const arePhonesValid = (phones: PhoneEntry[]) =>
  phones.every((phone) => phone.number.trim().length > 0);

/** Trims rows before sending them to the API. */
export const cleanPhones = (phones: PhoneEntry[]): PhoneEntry[] =>
  phones.map((phone) => ({
    ...phone,
    number: phone.number.trim(),
    label: phone.label?.trim() || null,
  }));
