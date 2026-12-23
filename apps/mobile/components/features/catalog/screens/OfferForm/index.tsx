import { useMemo } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Controller } from 'react-hook-form';
import { t } from 'i18next';
import { OfferType } from '@/apis/@types/common';
import { useGetOfferQuery } from '@/apis/services/catalog';
import {
  useGetBranchOptionsQuery,
  useGetCategoryOptionsQuery,
  useGetPackageOptionsQuery,
  useGetServiceOptionsQuery,
} from '@/apis/services/lookups';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  DateField,
  FormDropDown,
  FormInput,
  FormSwitch,
  Icon,
  ListSkeleton,
  QueryState,
  Text,
} from '@/components/shared/ui';
import dayjs from 'dayjs';
import FormSection from '../../components/FormSection';
import { OFFER_TYPES, OFFER_TYPE_LABEL } from '../../constants';
import useOfferForm, { offerTargetRules } from '../../hooks/useOfferForm';
import { validateOptionalNumber, validateRequiredNumber } from '../../utils';
import styles from './styles';

const VALUE_FIELD: Partial<
  Record<OfferType, { label: string; placeholder: string; isMoney?: boolean }>
> = {
  PERCENT_OFF: { label: 'OFFER_VALUE_PERCENT', placeholder: 'OFFER_VALUE_PERCENT_PLACEHOLDER' },
  AMOUNT_OFF: {
    label: 'OFFER_VALUE_AMOUNT',
    placeholder: 'OFFER_VALUE_AMOUNT_PLACEHOLDER',
    isMoney: true,
  },
  FIXED_PRICE: {
    label: 'OFFER_VALUE_FIXED_PRICE',
    placeholder: 'OFFER_VALUE_FIXED_PRICE_PLACEHOLDER',
    isMoney: true,
  },
  BONUS_UNITS: {
    label: 'OFFER_VALUE_BONUS_UNITS',
    placeholder: 'OFFER_VALUE_BONUS_UNITS_PLACEHOLDER',
  },
};

const TARGETS_HINT: Record<OfferType, string> = {
  PERCENT_OFF: 'OFFER_TARGETS_HINT_DISCOUNT',
  AMOUNT_OFF: 'OFFER_TARGETS_HINT_DISCOUNT',
  FIXED_PRICE: 'OFFER_TARGETS_HINT_FIXED_PRICE',
  BUY_X_GET_Y: 'OFFER_TARGETS_HINT_BUY_X_GET_Y',
  BONUS_UNITS: 'OFFER_TARGETS_HINT_BONUS_UNITS',
};

/** Add an offer (`/catalog/offers/new`) or edit one (`/catalog/offers/[id]/edit`). */
export default function OfferForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const offerQuery = useGetOfferQuery(id ?? '', { skip: !isEdit });
  const branchesQuery = useGetBranchOptionsQuery();
  const categoriesQuery = useGetCategoryOptionsQuery();
  const servicesQuery = useGetServiceOptionsQuery();
  const packagesQuery = useGetPackageOptionsQuery();
  const {
    control,
    submit,
    isSubmitting,
    type,
    allBranches,
    startsAt,
    endsAt,
    targetsError,
    clearDates,
  } = useOfferForm({ offer: offerQuery.data });

  const isUsed = (offerQuery.data?.usedCount ?? 0) > 0;
  const valueField = VALUE_FIELD[type];
  const targets = offerTargetRules(type);
  const today = dayjs().format('YYYY-MM-DD');

  const typeOptions = useMemo(
    () => OFFER_TYPES.map((value) => ({ value, label: t(OFFER_TYPE_LABEL[value]) })),
    []
  );
  const branchOptions = useMemo(
    () => (branchesQuery.data ?? []).map((branch) => ({ value: branch.id, label: branch.name })),
    [branchesQuery.data]
  );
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
        label: service.isActive
          ? `${service.name} · ${service.categoryName}`
          : `${service.name} (${t('CATALOG_SERVICE_DISABLED')})`,
      })),
    [servicesQuery.data]
  );
  const packageOptions = useMemo(
    () => (packagesQuery.data ?? []).map((pkg) => ({ value: pkg.id, label: pkg.name })),
    [packagesQuery.data]
  );

  return (
    <ScreenWrapper variant="main" isScrollable>
      <QueryState
        isLoading={isEdit && offerQuery.isLoading}
        isError={isEdit && offerQuery.isError}
        onRetry={offerQuery.refetch}
        loading={<ListSkeleton rows={6} variant="row" hasAvatar={false} />}
      >
        <View style={styles.content}>
          <View style={styles.note}>
            <Icon name="info" size={16} color="info" />
            <Text variant="sm" color="info" style={styles.noteText}>
              OFFER_OVERLAP_HINT
            </Text>
          </View>

          <FormSection title="CATALOG_SECTION_BASIC">
            <FormInput
              control={control}
              name="name"
              label="OFFER_NAME"
              placeholder="OFFER_NAME_PLACEHOLDER"
              rules={{ required: 'FIELD_REQUIRED' }}
            />
            <FormDropDown
              control={control}
              name="type"
              data={typeOptions}
              InputLabel="OFFER_TYPE"
              disabled={isUsed}
            />
            {isUsed && (
              <Text variant="xsm" color="caption">
                OFFER_TYPE_LOCKED_HINT
              </Text>
            )}
            {!!valueField && (
              <FormInput
                control={control}
                name="value"
                label={valueField.label}
                placeholder={valueField.placeholder}
                keyboardType="decimal-pad"
                isPlaceholderDotsHidden
                suffix={
                  valueField.isMoney ? (
                    <Text variant="sm" color="caption">
                      CURRENCY_LABEL
                    </Text>
                  ) : undefined
                }
                rules={{ validate: validateRequiredNumber }}
              />
            )}
            {type === 'BUY_X_GET_Y' && (
              <>
                <View style={styles.pair}>
                  <View style={styles.grow}>
                    <FormInput
                      control={control}
                      name="buyQty"
                      label="OFFER_BUY_QTY"
                      keyboardType="number-pad"
                      rules={{ validate: validateRequiredNumber }}
                    />
                  </View>
                  <View style={styles.grow}>
                    <FormInput
                      control={control}
                      name="getQty"
                      label="OFFER_GET_QTY"
                      keyboardType="number-pad"
                      rules={{ validate: validateRequiredNumber }}
                    />
                  </View>
                </View>
                <FormInput
                  control={control}
                  name="rewardValidityDays"
                  label="OFFER_REWARD_VALIDITY"
                  keyboardType="number-pad"
                  rules={{ validate: validateOptionalNumber }}
                />
                <Text variant="xsm" color="caption">
                  OFFER_REWARD_VALIDITY_HINT
                </Text>
              </>
            )}
            <FormInput
              control={control}
              name="label"
              label="OFFER_LABEL"
              placeholder="OFFER_LABEL_PLACEHOLDER"
              rules={{ required: 'FIELD_REQUIRED' }}
            />
            <Text variant="xsm" color="caption">
              OFFER_LABEL_HINT
            </Text>
          </FormSection>

          <FormSection title="OFFER_SECTION_PERIOD" hint="OFFER_PERIOD_HINT">
            <View style={styles.dates}>
              <View style={styles.grow}>
                <Controller
                  control={control}
                  name="startsAt"
                  render={({ field: { value, onChange } }) => (
                    <DateField
                      label="FROM"
                      placeholder="PICK_DATE"
                      value={value}
                      onChange={onChange}
                      isClearable
                    />
                  )}
                />
              </View>
              <View style={styles.grow}>
                <Controller
                  control={control}
                  name="endsAt"
                  render={({ field: { value, onChange }, fieldState }) => (
                    <DateField
                      label="TO"
                      placeholder="PICK_DATE"
                      value={value}
                      onChange={onChange}
                      isClearable
                      error={fieldState.error?.message}
                      minimumDate={startsAt ? dayjs(startsAt).toDate() : undefined}
                    />
                  )}
                />
              </View>
            </View>
            {(!!startsAt || !!endsAt) && (
              <Button
                title="OFFER_MAKE_ALWAYS_ON"
                variant="ghost"
                size="sm"
                onPress={() => clearDates()}
              />
            )}
            {!!endsAt && endsAt < today && (
              <Text variant="xsm" color="warning">
                OFFER_END_PASSED_HINT
              </Text>
            )}
            <FormSwitch
              control={control}
              name="isActive"
              label="OFFER_IS_ACTIVE"
              description="OFFER_IS_ACTIVE_HINT"
            />
          </FormSection>

          <FormSection title="CATALOG_SECTION_BRANCHES">
            <FormSwitch control={control} name="allBranches" label="OFFER_ALL_BRANCHES" />
            {!allBranches && (
              <FormDropDown
                control={control}
                name="branchIds"
                data={branchOptions}
                isMulti
                isLoading={branchesQuery.isLoading}
                InputPlaceholder="OFFER_CHOOSE_BRANCHES"
                requiredMessage="CATALOG_CHOOSE_BRANCH_REQUIRED"
              />
            )}
          </FormSection>

          <FormSection title="OFFER_SECTION_TARGETS" hint={TARGETS_HINT[type]}>
            {targets.categories && (
              <FormDropDown
                control={control}
                name="categoryIds"
                data={categoryOptions}
                isMulti
                isLoading={categoriesQuery.isLoading}
                InputLabel="OFFER_TARGET_CATEGORIES"
                InputPlaceholder="OFFER_CHOOSE_CATEGORIES"
              />
            )}
            {targets.services && (
              <FormDropDown
                control={control}
                name="serviceIds"
                data={serviceOptions}
                isMulti
                isLoading={servicesQuery.isLoading}
                InputLabel="OFFER_TARGET_SERVICES"
                InputPlaceholder="PKG_CHOOSE_SERVICES"
              />
            )}
            {targets.packages && (
              <FormDropDown
                control={control}
                name="packageIds"
                data={packageOptions}
                isMulti
                isLoading={packagesQuery.isLoading}
                InputLabel="OFFER_TARGET_PACKAGES"
                InputPlaceholder="OFFER_CHOOSE_PACKAGES"
              />
            )}
            {!!targetsError && (
              <Text variant="xsm" color="danger">
                {targetsError}
              </Text>
            )}
          </FormSection>

          <Button
            title={isEdit ? 'SAVE_CHANGES' : 'OFFER_ADD'}
            onPress={() => submit()}
            isLoading={isSubmitting}
          />
        </View>
      </QueryState>
    </ScreenWrapper>
  );
}
