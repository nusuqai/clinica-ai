import { View } from 'react-native';
import { Button, FormInput, Icon, IconButton, Text } from '@/components/shared/ui';
import { InputSize } from '@/components/shared/ui/Input/types';
import { validateOptionalNumber, validateRequiredNumber } from '../../utils';
import { ServiceTiersFieldsProps } from './types';
import styles from './styles';

/** Quantity tiers (from – to – total price) of a TIERED service. */
export default function ServiceTiersFields({ control, tiers }: ServiceTiersFieldsProps) {
  return (
    <View style={styles.list}>
      <Text variant="sm" color="caption">
        CATALOG_TIERS_HINT
      </Text>
      {tiers.fields.map((field, index) => (
        <View key={field.id} style={styles.row}>
          <View style={styles.cell}>
            <FormInput
              control={control}
              name={`tiers.${index}.minQty`}
              placeholder="CATALOG_TIER_FROM"
              keyboardType="number-pad"
              size={InputSize.sm}
              isPlaceholderDotsHidden
              rules={{ validate: validateRequiredNumber }}
            />
          </View>
          <View style={styles.cell}>
            <FormInput
              control={control}
              name={`tiers.${index}.maxQty`}
              placeholder="CATALOG_TIER_TO"
              keyboardType="number-pad"
              size={InputSize.sm}
              isPlaceholderDotsHidden
              rules={{ validate: validateOptionalNumber }}
            />
          </View>
          <View style={styles.cell}>
            <FormInput
              control={control}
              name={`tiers.${index}.price`}
              placeholder="PRICE"
              keyboardType="decimal-pad"
              size={InputSize.sm}
              isPlaceholderDotsHidden
              rules={{ validate: validateRequiredNumber }}
            />
          </View>
          <View style={styles.remove}>
            <IconButton
              icon="trash2"
              tone="danger"
              onPress={() => tiers.remove(index)}
              accessibilityLabel="CATALOG_REMOVE_TIER"
            />
          </View>
        </View>
      ))}
      <Button
        title="CATALOG_ADD_TIER"
        variant="outlined"
        size="sm"
        prefix={<Icon name="plus" size={16} color="action" />}
        onPress={() => tiers.append({ minQty: '', maxQty: '', price: '' })}
      />
    </View>
  );
}
