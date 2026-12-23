import { useMemo } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Controller } from 'react-hook-form';
import { t } from 'i18next';
import { useGetBranchOptionsQuery, useGetPackageOptionsQuery } from '@/apis/services/lookups';
import { useGetPackageSaleQuoteQuery } from '@/apis/services/patientPackages';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Badge,
  Button,
  DropDown,
  EmptyState,
  FormDropDown,
  FormInput,
  FormSwitch,
  Icon,
  InfoRow,
  ListSkeleton,
  QueryState,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { formatDate, formatMoney } from '@/utils/format';
import useSellPackageForm from '../../hooks/useSellPackageForm';
import styles from './styles';

/** `/patient-packages/sell?patientId=`: pick a package and branch, see the quote, sell. */
export default function SellPackage() {
  const { patientId } = useLocalSearchParams<{ patientId: string }>();
  const branchesQuery = useGetBranchOptionsQuery();
  const { control, submit, isSubmitting, branchId, packageId, resetPackage } = useSellPackageForm({
    patientId: patientId ?? '',
    branches: branchesQuery.data,
  });
  const packagesQuery = useGetPackageOptionsQuery(branchId ? { branchId } : undefined, {
    skip: !branchId,
  });
  const quoteQuery = useGetPackageSaleQuoteQuery(
    { packageId, branchId, patientId: patientId ?? '' },
    { skip: !packageId || !branchId || !patientId }
  );
  const quote = quoteQuery.data;

  const branchOptions = useMemo(
    () => (branchesQuery.data ?? []).map((branch) => ({ value: branch.id, label: branch.name })),
    [branchesQuery.data]
  );
  const packageOptions = useMemo(
    () =>
      (packagesQuery.data ?? []).map((pkg) => ({
        value: pkg.id,
        label: `${pkg.name} · ${formatMoney(pkg.price)}`,
      })),
    [packagesQuery.data]
  );

  if (!patientId) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState icon="circleAlert" title="PP_NO_PATIENT" />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable>
      <QueryState
        isLoading={branchesQuery.isLoading}
        isError={branchesQuery.isError}
        onRetry={branchesQuery.refetch}
        loading={<ListSkeleton rows={3} variant="row" hasAvatar={false} />}
      >
        <View style={styles.content}>
          <SectionCard>
            <View style={styles.fields}>
              <Controller
                control={control}
                name="branchId"
                rules={{ required: 'FIELD_REQUIRED' }}
                render={({ field: { value, onChange }, fieldState }) => (
                  <DropDown
                    data={branchOptions}
                    inputValue={value}
                    onChange={(next) => {
                      const nextValue = typeof next === 'string' ? next : '';
                      if (nextValue !== value) resetPackage();
                      onChange(nextValue);
                    }}
                    InputLabel="BRANCH"
                    error={fieldState.error?.message}
                  />
                )}
              />
              <Text variant="xsm" color="caption">
                PP_BRANCH_HINT
              </Text>
              <FormDropDown
                control={control}
                name="packageId"
                data={packageOptions}
                InputLabel="PP_PACKAGE"
                InputPlaceholder="PP_CHOOSE_PACKAGE"
                emptyPlaceholder="PP_NO_PACKAGES_IN_BRANCH"
                isLoading={packagesQuery.isFetching}
                disabled={!branchId}
                requiredMessage="FIELD_REQUIRED"
              />
            </View>
          </SectionCard>

          {!!packageId && (
            <SectionCard title="PP_PACKAGE_DETAILS">
              <QueryState
                isLoading={quoteQuery.isFetching}
                isError={quoteQuery.isError}
                onRetry={quoteQuery.refetch}
                isCompact
                loading={<ListSkeleton rows={3} variant="row" hasAvatar={false} />}
              >
                {!!quote && (
                  <View style={styles.quote}>
                    <View style={styles.priceRow}>
                      <Text variant="H3" autoTranslate={false}>
                        {formatMoney(quote.price)}
                      </Text>
                      {Number(quote.price) !== Number(quote.basePrice) && (
                        <Text variant="sm" color="caption" autoTranslate={false}>
                          {t('PP_INSTEAD_OF', { price: formatMoney(quote.basePrice) })}
                        </Text>
                      )}
                      {!!quote.offerLabel && (
                        <Badge
                          label={quote.offerLabel}
                          tone="info"
                          icon="ticketPercent"
                          autoTranslate={false}
                        />
                      )}
                    </View>
                    {!!quote.includes.length && (
                      <View style={styles.includes}>
                        <Text variant="sm" color="body">
                          PP_INCLUDES
                        </Text>
                        {quote.includes.map((line) => (
                          <View key={line} style={styles.includeRow}>
                            <Icon name="check" size={14} color="success" />
                            <Text variant="sm" autoTranslate={false}>
                              {line}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                    <InfoRow
                      label="PP_EXPIRES_AT"
                      icon="hourglass"
                      value={`${formatDate(quote.expiresAt)} (${t('PP_VALIDITY_DAYS', { count: quote.validityDays })})`}
                    />
                    {!!quote.terms && <InfoRow label="PP_TERMS" value={quote.terms} isStacked />}
                  </View>
                )}
              </QueryState>
            </SectionCard>
          )}

          <SectionCard>
            <View style={styles.fields}>
              <FormSwitch
                control={control}
                name="isPaid"
                label="PP_PAID_NOW"
                description="PP_PAID_NOW_HINT"
              />
              <FormInput
                control={control}
                name="note"
                label="PP_NOTE"
                placeholder="TYPE_HERE"
                isOptional
              />
            </View>
          </SectionCard>

          <Button
            title="PP_SELL_SUBMIT"
            onPress={() => submit()}
            isLoading={isSubmitting}
            disabled={!quote}
          />
        </View>
      </QueryState>
    </ScreenWrapper>
  );
}
