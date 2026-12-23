import { View } from 'react-native';
import { t } from 'i18next';
import { AlertVariable } from '@/apis/services/assistant/types';
import { Button, DropDown, Icon, IconButton, Input, Text } from '@/components/shared/ui';
import { VARIABLE_SOURCES } from '../../constants';
import { AlertVariablesFieldProps } from './types';
import styles from './styles';

/** Rows mapping each template variable `{{n}}` to the value it is filled with. */
export default function AlertVariablesField({ value, onChange }: AlertVariablesFieldProps) {
  const sourceOptions = VARIABLE_SOURCES.map((item) => ({
    value: item.value,
    label: t(item.label),
  }));

  const update = (index: number, patch: Partial<AlertVariable>) =>
    onChange(value.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)));

  const add = () =>
    onChange([...value, { variable: String(value.length + 1), source: 'EVENT_DETAILS' }]);

  return (
    <View style={styles.container}>
      {value.length === 0 && (
        <Text variant="sm" color="caption">
          ASSISTANT_NO_VARIABLES
        </Text>
      )}
      {value.map((row, index) => (
        <View key={index} style={styles.row}>
          <View style={styles.variable}>
            <Input
              label="ASSISTANT_VARIABLE"
              value={row.variable}
              onChange={(text) => update(index, { variable: text.replace(/[^\d]/g, '') })}
              keyboardType="number-pad"
              inputStyle={styles.ltr}
              placeholder="1"
            />
          </View>
          <View style={styles.source}>
            <DropDown
              InputLabel="ASSISTANT_VARIABLE_SOURCE"
              data={sourceOptions}
              inputValue={row.source}
              onChange={(next) => {
                const source = VARIABLE_SOURCES.find((item) => item.value === next)?.value;
                if (source) update(index, { source });
              }}
            />
          </View>
          <View style={styles.remove}>
            <IconButton
              icon="trash2"
              tone="danger"
              accessibilityLabel="DELETE"
              onPress={() => onChange(value.filter((_row, rowIndex) => rowIndex !== index))}
            />
          </View>
        </View>
      ))}
      <Button
        title="ASSISTANT_ADD_VARIABLE"
        variant="outlined"
        size="md"
        prefix={<Icon name="plus" size={16} color="action" />}
        onPress={add}
      />
    </View>
  );
}
