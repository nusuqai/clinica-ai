import { View } from 'react-native';
import { t } from 'i18next';
import { Button, FormDropDown, FormInput, Icon, IconButton, Text } from '@/components/shared/ui';
import { InputSize } from '@/components/shared/ui/Input/types';
import { validateOptionalNumber } from '../../utils';
import { ServiceProvidersFieldsProps } from './types';
import styles from './styles';

/** Who provides the service, each with an optional own price and duration. */
export default function ServiceProvidersFields({
  control,
  providers,
  selected,
  doctors,
  isLoadingDoctors,
}: ServiceProvidersFieldsProps) {
  const optionsFor = (index: number) => {
    const takenElsewhere = new Set(
      selected.filter((_, i) => i !== index).map((provider) => provider.doctorId)
    );
    return doctors
      .filter((doctor) => !takenElsewhere.has(doctor.id))
      .map((doctor) => ({
        value: doctor.id,
        label: doctor.isActive ? doctor.fullName : `${doctor.fullName} (${t('INACTIVE')})`,
      }));
  };

  return (
    <View style={styles.list}>
      {!providers.fields.length && (
        <Text variant="sm" color="caption">
          CATALOG_NO_PROVIDERS_YET
        </Text>
      )}
      {providers.fields.map((field, index) => (
        <View key={field.id} style={styles.provider}>
          <View style={styles.head}>
            <View style={styles.grow}>
              <FormDropDown
                control={control}
                name={`providers.${index}.doctorId`}
                data={optionsFor(index)}
                InputPlaceholder="CATALOG_CHOOSE_PROVIDER"
                isLoading={isLoadingDoctors}
                requiredMessage="FIELD_REQUIRED"
              />
            </View>
            <IconButton
              icon="trash2"
              tone="danger"
              onPress={() => providers.remove(index)}
              accessibilityLabel="CATALOG_REMOVE_PROVIDER"
            />
          </View>
          <View style={styles.overrides}>
            <View style={styles.grow}>
              <FormInput
                control={control}
                name={`providers.${index}.price`}
                placeholder="CATALOG_PROVIDER_PRICE"
                keyboardType="decimal-pad"
                size={InputSize.sm}
                isPlaceholderDotsHidden
                rules={{ validate: validateOptionalNumber }}
              />
            </View>
            <View style={styles.grow}>
              <FormInput
                control={control}
                name={`providers.${index}.durationMin`}
                placeholder="CATALOG_PROVIDER_DURATION"
                keyboardType="number-pad"
                size={InputSize.sm}
                isPlaceholderDotsHidden
                rules={{ validate: validateOptionalNumber }}
              />
            </View>
          </View>
        </View>
      ))}
      <Button
        title="CATALOG_ADD_PROVIDER"
        variant="outlined"
        size="sm"
        prefix={<Icon name="userPlus" size={16} color="action" />}
        disabled={!!doctors.length && selected.length >= doctors.length}
        onPress={() => providers.append({ doctorId: '', price: '', durationMin: '' })}
      />
    </View>
  );
}
