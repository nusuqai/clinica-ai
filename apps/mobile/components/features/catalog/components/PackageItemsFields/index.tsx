import { View } from 'react-native';
import { Controller } from 'react-hook-form';
import { t } from 'i18next';
import {
  Button,
  FormDropDown,
  FormInput,
  Icon,
  IconButton,
  SegmentedControl,
  Text,
} from '@/components/shared/ui';
import { CreditType } from '@/apis/@types/common';
import { CREDIT_TYPE_LABEL } from '../../constants';
import { EMPTY_PACKAGE_ITEM, PackageCoverage } from '../../hooks/usePackageForm';
import { validateRequiredNumber } from '../../utils';
import { PackageItemsFieldsProps } from './types';
import styles from './styles';

const CREDIT_OPTIONS = (Object.keys(CREDIT_TYPE_LABEL) as CreditType[]).map((value) => ({
  value,
  label: CREDIT_TYPE_LABEL[value],
}));

const COVERAGE_OPTIONS: { value: PackageCoverage; label: string }[] = [
  { value: 'CATEGORY', label: 'PKG_COVERAGE_CATEGORY' },
  { value: 'SERVICES', label: 'PKG_COVERAGE_SERVICES' },
];

/** What the package includes: one or more credit lines (sessions / units + coverage). */
export default function PackageItemsFields({
  control,
  items,
  values,
  categoryOptions,
  serviceOptions,
  isLoadingServices,
}: PackageItemsFieldsProps) {
  return (
    <View style={styles.list}>
      {items.fields.map((field, index) => {
        const line = values[index] ?? EMPTY_PACKAGE_ITEM;
        return (
          <View key={field.id} style={styles.line}>
            <View style={styles.head}>
              <Text variant="sm" fontFamily="font700" autoTranslate={false} style={styles.grow}>
                {`${t('PKG_CREDIT_LINE')} ${index + 1}`}
              </Text>
              {items.fields.length > 1 && (
                <IconButton
                  icon="trash2"
                  tone="danger"
                  onPress={() => items.remove(index)}
                  accessibilityLabel="PKG_REMOVE_CREDIT_LINE"
                />
              )}
            </View>
            <Controller
              control={control}
              name={`items.${index}.creditType`}
              render={({ field: { value, onChange } }) => (
                <SegmentedControl options={CREDIT_OPTIONS} value={value} onChange={onChange} />
              )}
            />
            <FormInput
              control={control}
              name={`items.${index}.quantity`}
              label={line.creditType === 'SESSIONS' ? 'PKG_SESSIONS_COUNT' : 'PKG_UNITS_COUNT'}
              placeholder={
                line.creditType === 'SESSIONS'
                  ? 'PKG_SESSIONS_PLACEHOLDER'
                  : 'PKG_UNITS_PLACEHOLDER'
              }
              keyboardType="number-pad"
              rules={{ validate: validateRequiredNumber }}
            />
            <Text variant="sm" color="body">
              PKG_USED_FOR
            </Text>
            <Controller
              control={control}
              name={`items.${index}.coverage`}
              render={({ field: { value, onChange } }) => (
                <SegmentedControl options={COVERAGE_OPTIONS} value={value} onChange={onChange} />
              )}
            />
            {line.coverage === 'CATEGORY' ? (
              <FormDropDown
                control={control}
                name={`items.${index}.categoryId`}
                data={categoryOptions}
                InputPlaceholder="CATALOG_CHOOSE_CATEGORY"
                requiredMessage="FIELD_REQUIRED"
              />
            ) : (
              <FormDropDown
                control={control}
                name={`items.${index}.serviceIds`}
                data={serviceOptions}
                isMulti
                isLoading={isLoadingServices}
                InputPlaceholder="PKG_CHOOSE_SERVICES"
                requiredMessage="PKG_CHOOSE_SERVICES_REQUIRED"
              />
            )}
          </View>
        );
      })}
      <Button
        title="PKG_ADD_CREDIT_LINE"
        variant="outlined"
        size="sm"
        prefix={<Icon name="plus" size={16} color="action" />}
        onPress={() => items.append({ ...EMPTY_PACKAGE_ITEM })}
      />
    </View>
  );
}
