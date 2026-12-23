import { useMemo } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Controller } from 'react-hook-form';
import { useGetCategoriesQuery, useGetPackageQuery } from '@/apis/services/catalog';
import { useGetBranchOptionsQuery, useGetServiceOptionsQuery } from '@/apis/services/lookups';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  FormDropDown,
  FormInput,
  FormSwitch,
  Icon,
  ListSkeleton,
  QueryState,
  Text,
} from '@/components/shared/ui';
import BranchPricesField from '../../components/BranchPricesField';
import FormSection from '../../components/FormSection';
import PackageItemsFields from '../../components/PackageItemsFields';
import ValidityDaysField from '../../components/ValidityDaysField';
import usePackageForm from '../../hooks/usePackageForm';
import { numberOrNull, validateRequiredNumber } from '../../utils';
import styles from './styles';

/** Add a package (`/catalog/packages/new`) or edit one (`/catalog/packages/[id]/edit`). */
export default function PackageForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const packageQuery = useGetPackageQuery(id ?? '', { skip: !isEdit });
  const categoriesQuery = useGetCategoriesQuery();
  const branchesQuery = useGetBranchOptionsQuery();
  const servicesQuery = useGetServiceOptionsQuery();
  const { control, submit, isSubmitting, allBranches, items, itemValues } = usePackageForm({
    pkg: packageQuery.data,
  });

  const categoryOptions = useMemo(
    () =>
      (categoriesQuery.data ?? []).map((category) => ({
        value: category.id,
        label: category.name,
      })),
    [categoriesQuery.data]
  );
  const serviceOptions = useMemo(
    () =>
      (servicesQuery.data ?? []).map((service) => ({
        value: service.id,
        label: `${service.name} · ${service.categoryName}`,
      })),
    [servicesQuery.data]
  );

  return (
    <ScreenWrapper variant="main" isScrollable>
      <QueryState
        isLoading={(isEdit && packageQuery.isLoading) || categoriesQuery.isLoading}
        isError={(isEdit && packageQuery.isError) || categoriesQuery.isError}
        onRetry={() => {
          if (isEdit) packageQuery.refetch();
          categoriesQuery.refetch();
        }}
        loading={<ListSkeleton rows={6} variant="row" hasAvatar={false} />}
      >
        <View style={styles.content}>
          {isEdit && (
            <View style={styles.note}>
              <Icon name="info" size={16} color="info" />
              <Text variant="sm" color="info" style={styles.noteText}>
                PKG_EDIT_HINT
              </Text>
            </View>
          )}

          <FormSection title="CATALOG_SECTION_BASIC">
            <FormInput
              control={control}
              name="name"
              label="PKG_NAME"
              placeholder="PKG_NAME_PLACEHOLDER"
              rules={{ required: 'FIELD_REQUIRED' }}
            />
            <FormDropDown
              control={control}
              name="categoryId"
              data={categoryOptions}
              InputLabel="CATALOG_CATEGORY"
              InputPlaceholder="CATALOG_CHOOSE_CATEGORY"
              emptyPlaceholder="CATALOG_NO_CATEGORIES_TITLE"
              requiredMessage="FIELD_REQUIRED"
            />
            <FormInput
              control={control}
              name="price"
              label="PRICE"
              placeholder="CATALOG_PRICE_PLACEHOLDER"
              keyboardType="decimal-pad"
              suffix={
                <Text variant="sm" color="caption">
                  CURRENCY_LABEL
                </Text>
              }
              rules={{ validate: validateRequiredNumber }}
            />
            <Controller
              control={control}
              name="validityDays"
              rules={{
                validate: (value) => (numberOrNull(value) ?? 0) > 0 || 'PKG_VALIDITY_REQUIRED',
              }}
              render={({ field: { value, onChange }, fieldState }) => (
                <ValidityDaysField
                  value={value}
                  onChange={onChange}
                  error={fieldState.error?.message}
                />
              )}
            />
          </FormSection>

          <FormSection title="PKG_SECTION_INCLUDES" hint="PKG_INCLUDES_HINT">
            <PackageItemsFields
              control={control}
              items={items}
              values={itemValues}
              categoryOptions={categoryOptions}
              serviceOptions={serviceOptions}
              isLoadingServices={servicesQuery.isLoading}
            />
          </FormSection>

          <FormSection title="CATALOG_SECTION_BRANCHES" hint="PKG_BRANCHES_HINT">
            <FormSwitch control={control} name="allBranches" label="PKG_ALL_BRANCHES" />
            <Controller
              control={control}
              name="branches"
              rules={{
                validate: (value, values) =>
                  values.allBranches || value.length > 0 || 'CATALOG_CHOOSE_BRANCH_REQUIRED',
              }}
              render={({ field: { value, onChange }, fieldState }) => (
                <QueryState
                  isLoading={branchesQuery.isLoading}
                  isError={branchesQuery.isError}
                  onRetry={branchesQuery.refetch}
                  isCompact
                  loading={<ListSkeleton rows={2} variant="row" hasAvatar={false} />}
                >
                  <BranchPricesField
                    branches={branchesQuery.data ?? []}
                    allBranches={allBranches}
                    value={value}
                    onChange={onChange}
                    error={fieldState.error?.message}
                  />
                </QueryState>
              )}
            />
          </FormSection>

          <FormSection title="PKG_SECTION_DETAILS">
            <FormInput
              control={control}
              name="description"
              label="PKG_DESCRIPTION"
              placeholder="TYPE_HERE"
              isOptional
              multiline
              containerStyle={styles.multilineContainer}
              inputStyle={styles.multiline}
            />
            <Text variant="xsm" color="caption">
              CATALOG_DESCRIPTION_HINT
            </Text>
            <FormInput
              control={control}
              name="terms"
              label="PKG_TERMS"
              placeholder="PKG_TERMS_PLACEHOLDER"
              isOptional
              multiline
              containerStyle={styles.multilineContainer}
              inputStyle={styles.multiline}
            />
            <Text variant="xsm" color="caption">
              PKG_TERMS_HINT
            </Text>
          </FormSection>

          <FormSection title="CATALOG_SECTION_AGENT" hint="CATALOG_AGENT_NOTES_HINT">
            <FormInput
              control={control}
              name="agentNotes"
              label="CATALOG_AGENT_NOTES"
              placeholder="TYPE_HERE"
              isOptional
              multiline
              containerStyle={styles.multilineContainer}
              inputStyle={styles.multiline}
            />
          </FormSection>

          <Button
            title={isEdit ? 'SAVE_CHANGES' : 'PKG_ADD'}
            onPress={() => submit()}
            isLoading={isSubmitting}
          />
        </View>
      </QueryState>
    </ScreenWrapper>
  );
}
