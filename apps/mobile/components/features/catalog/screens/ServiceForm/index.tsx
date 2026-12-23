import { useMemo } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Controller } from 'react-hook-form';
import { t } from 'i18next';
import { useGetServiceQuery, useGetCategoriesQuery } from '@/apis/services/catalog';
import {
  useGetBranchOptionsQuery,
  useGetDoctorOptionsQuery,
  useGetServiceOptionsQuery,
} from '@/apis/services/lookups';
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
import ServiceProvidersFields from '../../components/ServiceProvidersFields';
import ServiceTiersFields from '../../components/ServiceTiersFields';
import {
  PRICING_TYPES,
  PRICING_TYPE_LABEL,
  SERVICE_KINDS,
  SERVICE_KIND_LABEL,
} from '../../constants';
import useServiceForm from '../../hooks/useServiceForm';
import { validateOptionalNumber, validateRequiredNumber } from '../../utils';
import styles from './styles';

/** Add a service (`/catalog/services/new`) or edit one (`/catalog/services/[id]/edit`). */
export default function ServiceForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const serviceQuery = useGetServiceQuery(id ?? '', { skip: !isEdit });
  const categoriesQuery = useGetCategoriesQuery();
  const branchesQuery = useGetBranchOptionsQuery();
  const doctorsQuery = useGetDoctorOptionsQuery();
  const serviceOptionsQuery = useGetServiceOptionsQuery();

  const {
    control,
    submit,
    isSubmitting,
    kind,
    pricingType,
    allBranches,
    preCheckServiceId,
    selectedProviders,
    tiers,
    providers,
  } = useServiceForm({ service: serviceQuery.data });

  const isOperation = kind === 'OPERATION';
  const currency = t('CURRENCY_LABEL');

  const categoryOptions = useMemo(
    () =>
      (categoriesQuery.data ?? []).map((category) => ({
        value: category.id,
        label: category.isActive
          ? category.name
          : `${category.name} (${t('CATALOG_CATEGORY_DISABLED')})`,
      })),
    [categoriesQuery.data]
  );
  const kindOptions = useMemo(
    () => SERVICE_KINDS.map((value) => ({ value, label: t(SERVICE_KIND_LABEL[value]) })),
    []
  );
  const pricingOptions = useMemo(
    () => PRICING_TYPES.map((value) => ({ value, label: t(PRICING_TYPE_LABEL[value]) })),
    []
  );
  const preCheckOptions = useMemo(
    () => [
      { value: '', label: t('CATALOG_NO_PRECHECK') },
      ...(serviceOptionsQuery.data ?? [])
        .filter((option) => option.id !== id)
        .map((option) => ({ value: option.id, label: option.name })),
    ],
    [serviceOptionsQuery.data, id]
  );

  return (
    <ScreenWrapper variant="main" isScrollable>
      <QueryState
        isLoading={(isEdit && serviceQuery.isLoading) || categoriesQuery.isLoading}
        isError={(isEdit && serviceQuery.isError) || categoriesQuery.isError}
        onRetry={() => {
          if (isEdit) serviceQuery.refetch();
          categoriesQuery.refetch();
        }}
        loading={<ListSkeleton rows={6} variant="row" hasAvatar={false} />}
      >
        <View style={styles.content}>
          <FormSection title="CATALOG_SECTION_BASIC">
            <FormInput
              control={control}
              name="name"
              label="CATALOG_SERVICE_NAME"
              placeholder="CATALOG_SERVICE_NAME_PLACEHOLDER"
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
            <FormDropDown
              control={control}
              name="kind"
              data={kindOptions}
              InputLabel="CATALOG_SERVICE_KIND"
            />
            <Text variant="xsm" color="caption">
              CATALOG_SERVICE_KIND_HINT
            </Text>
          </FormSection>

          <FormSection title="CATALOG_SECTION_PRICING">
            <FormDropDown
              control={control}
              name="pricingType"
              data={pricingOptions}
              InputLabel="CATALOG_PRICING_TYPE"
            />
            {(pricingType === 'FIXED' || pricingType === 'PER_UNIT') && (
              <FormInput
                control={control}
                name="price"
                label={pricingType === 'PER_UNIT' ? 'CATALOG_UNIT_PRICE' : 'PRICE'}
                placeholder="CATALOG_PRICE_PLACEHOLDER"
                keyboardType="decimal-pad"
                isOptional
                suffix={
                  <Text variant="sm" color="caption" autoTranslate={false}>
                    {currency}
                  </Text>
                }
                rules={{ validate: validateOptionalNumber }}
              />
            )}
            {pricingType === 'PER_UNIT' && (
              <View style={styles.pair}>
                <View style={styles.grow}>
                  <FormInput
                    control={control}
                    name="unitLabel"
                    label="CATALOG_UNIT_LABEL"
                    placeholder="CATALOG_UNIT_LABEL_PLACEHOLDER"
                    rules={{ required: 'FIELD_REQUIRED' }}
                  />
                </View>
                <View style={styles.grow}>
                  <FormInput
                    control={control}
                    name="minQuantity"
                    label="CATALOG_MIN_QUANTITY"
                    placeholder="CATALOG_MIN_QUANTITY_PLACEHOLDER"
                    keyboardType="number-pad"
                    isOptional
                    rules={{ validate: validateOptionalNumber }}
                  />
                </View>
              </View>
            )}
            {pricingType === 'STARTING_FROM' && (
              <View style={styles.pair}>
                <View style={styles.grow}>
                  <FormInput
                    control={control}
                    name="priceMin"
                    label="CATALOG_PRICE_MIN"
                    placeholder="CATALOG_PRICE_PLACEHOLDER"
                    keyboardType="decimal-pad"
                    rules={{ validate: validateRequiredNumber }}
                  />
                </View>
                <View style={styles.grow}>
                  <FormInput
                    control={control}
                    name="priceMax"
                    label="CATALOG_PRICE_MAX"
                    placeholder="CATALOG_PRICE_PLACEHOLDER"
                    keyboardType="decimal-pad"
                    isOptional
                    rules={{ validate: validateOptionalNumber }}
                  />
                </View>
              </View>
            )}
            {pricingType === 'TIERED' && <ServiceTiersFields control={control} tiers={tiers} />}
            {pricingType === 'AFTER_SERVICE' && (
              <Text variant="sm" color="caption">
                CATALOG_AFTER_SERVICE_HINT
              </Text>
            )}
            {(pricingType === 'FIXED' || pricingType === 'PER_UNIT') && (
              <Text variant="xsm" color="caption">
                CATALOG_PRICE_HINT
              </Text>
            )}
          </FormSection>

          <FormSection title="CATALOG_SECTION_BOOKING">
            <FormInput
              control={control}
              name="durationMin"
              label="CATALOG_DURATION"
              placeholder="CATALOG_DURATION_PLACEHOLDER"
              keyboardType="number-pad"
              isOptional
              rules={{ validate: validateOptionalNumber }}
            />
            {isOperation ? (
              <View style={styles.note}>
                <Icon name="info" size={16} color="info" />
                <Text variant="sm" color="info" style={styles.noteText}>
                  CATALOG_OPERATION_NOT_BOOKABLE_HINT
                </Text>
              </View>
            ) : (
              <FormSwitch
                control={control}
                name="bookable"
                label="CATALOG_BOOKABLE"
                description="CATALOG_BOOKABLE_HINT"
              />
            )}
            <FormSwitch
              control={control}
              name="allBranches"
              label="CATALOG_ALL_BRANCHES"
              description={allBranches ? 'CATALOG_ALL_BRANCHES_HINT' : 'CATALOG_SOME_BRANCHES_HINT'}
            />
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

          <FormSection title="CATALOG_SECTION_PROVIDERS" hint="CATALOG_PROVIDERS_HINT">
            <ServiceProvidersFields
              control={control}
              providers={providers}
              selected={selectedProviders ?? []}
              doctors={doctorsQuery.data ?? []}
              isLoadingDoctors={doctorsQuery.isLoading}
            />
          </FormSection>

          <FormSection title="CATALOG_SECTION_PRECHECK" hint="CATALOG_PRECHECK_HINT">
            <FormDropDown
              control={control}
              name="preCheckServiceId"
              data={preCheckOptions}
              InputLabel="CATALOG_PRECHECK_SERVICE"
              InputPlaceholder="CATALOG_NO_PRECHECK"
              isLoading={serviceOptionsQuery.isLoading}
            />
            {!!preCheckServiceId && (
              <FormSwitch
                control={control}
                name="preCheckFeeDeducted"
                label="CATALOG_PRECHECK_FEE_DEDUCTED"
                description="CATALOG_PRECHECK_FEE_DEDUCTED_HINT"
              />
            )}
          </FormSection>

          <FormSection title="CATALOG_SECTION_INSTRUCTIONS">
            <FormInput
              control={control}
              name="description"
              label="CATALOG_SERVICE_DESCRIPTION"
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
              name="prepInstructions"
              label={isOperation ? 'CATALOG_PREOP_INSTRUCTIONS' : 'CATALOG_PREP_INSTRUCTIONS'}
              placeholder="TYPE_HERE"
              isOptional
              multiline
              containerStyle={styles.multilineContainer}
              inputStyle={styles.multiline}
            />
            {isOperation && (
              <>
                <FormInput
                  control={control}
                  name="operationChecklist"
                  label="CATALOG_OPERATION_CHECKLIST"
                  placeholder="CATALOG_OPERATION_CHECKLIST_PLACEHOLDER"
                  isOptional
                  multiline
                  containerStyle={styles.multilineContainer}
                  inputStyle={styles.multiline}
                />
                <Text variant="xsm" color="caption">
                  CATALOG_OPERATION_CHECKLIST_HINT
                </Text>
                <FormInput
                  control={control}
                  name="postOpInstructions"
                  label="CATALOG_POSTOP_INSTRUCTIONS"
                  placeholder="TYPE_HERE"
                  isOptional
                  multiline
                  containerStyle={styles.multilineContainer}
                  inputStyle={styles.multiline}
                />
              </>
            )}
          </FormSection>

          <FormSection title="CATALOG_SECTION_AGENT" hint="CATALOG_AGENT_NOTES_HINT">
            <FormInput
              control={control}
              name="agentNotes"
              label="CATALOG_AGENT_NOTES"
              placeholder="CATALOG_AGENT_NOTES_PLACEHOLDER"
              isOptional
              multiline
              containerStyle={styles.multilineContainer}
              inputStyle={styles.multiline}
            />
          </FormSection>

          <Button
            title={isEdit ? 'SAVE_CHANGES' : 'CATALOG_ADD_SERVICE'}
            onPress={() => submit()}
            isLoading={isSubmitting}
          />
        </View>
      </QueryState>
    </ScreenWrapper>
  );
}
