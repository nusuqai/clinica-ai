import { Fragment } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { t } from 'i18next';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  Checkbox,
  EmptyState,
  Icon,
  ListSkeleton,
  QueryState,
  Text,
} from '@/components/shared/ui';
import { formatMoney } from '@/utils/format';
import AddedServiceCard from '../../components/AddedServiceCard';
import CompletionLineCard from '../../components/CompletionLineCard';
import { isOpenStatus } from '../../constants';
import useCompleteVisit from '../../hooks/useCompleteVisit';
import styles from './styles';

/** "Complete visit": record what actually happened, then mark the appointment completed. */
export default function CompleteVisit() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const visit = useCompleteVisit(id);
  const { draft } = visit;
  const hasErrors = Object.keys(visit.errors).length > 0;

  return (
    <ScreenWrapper variant="main" isScrollable>
      <QueryState
        isLoading={visit.isLoading}
        isError={visit.isError}
        onRetry={visit.refetch}
        loading={<ListSkeleton rows={3} variant="card" hasAvatar={false} />}
      >
        {!!draft &&
          (!isOpenStatus(draft.status) ? (
            <EmptyState
              icon="circleCheck"
              title="APPT_ALREADY_CLOSED"
              action={{ title: 'BACK', onPress: () => router.back() }}
            />
          ) : (
            <Fragment>
              <View style={styles.heading}>
                <Text variant="H3" autoTranslate={false}>
                  {draft.patientName}
                </Text>
                <Text variant="sm" color="caption" autoTranslate={false}>
                  {draft.doctorName}
                </Text>
              </View>

              <View style={styles.list}>
                {draft.lines.map((line) => (
                  <CompletionLineCard
                    key={line.itemId}
                    line={line}
                    state={visit.lines[line.itemId]}
                    error={visit.errors[line.itemId]}
                    onChange={(patch) => visit.patchLine(line.itemId, patch)}
                  />
                ))}
                {visit.added.map((item) => (
                  <AddedServiceCard
                    key={item.key}
                    item={item}
                    options={visit.availableToAdd(item.serviceId)}
                    service={draft.addable.find((service) => service.id === item.serviceId)}
                    error={visit.errors[`added-${item.key}`]}
                    onChange={(patch) => visit.patchAdded(item.key, patch)}
                    onRemove={() => visit.removeAdded(item.key)}
                  />
                ))}
              </View>

              {draft.addable.length > 0 && (
                <View style={styles.addButton}>
                  <Button
                    size="sm"
                    variant="outlined"
                    title="APPT_ADD_EXTRA_SERVICE"
                    prefix={<Icon name="plus" size={16} color="primary" />}
                    onPress={visit.addService}
                  />
                </View>
              )}

              {draft.unpaidPackages.length > 0 && (
                <View style={styles.unpaid}>
                  <Text variant="md" fontFamily="font600" color="warning">
                    APPT_UNPAID_PACKAGES
                  </Text>
                  {draft.unpaidPackages.map((pkg) => {
                    const label = t('APPT_PACKAGE_PAID_CONFIRM', {
                      name: pkg.name,
                      price: formatMoney(pkg.pricePaid),
                    });
                    return (
                      <Pressable
                        key={pkg.id}
                        style={styles.unpaidRow}
                        onPress={() => visit.togglePaid(pkg.id)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: !!visit.paid[pkg.id] }}
                        accessibilityLabel={label}
                      >
                        <View pointerEvents="none">
                          <Checkbox checked={!!visit.paid[pkg.id]} />
                        </View>
                        <Text
                          variant="sm"
                          color="body"
                          autoTranslate={false}
                          style={styles.unpaidText}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              {hasErrors && (
                <Text variant="sm" color="danger">
                  APPT_COMPLETE_FIX_ERRORS
                </Text>
              )}

              <View style={styles.footer}>
                <Button title="CANCEL" variant="outlined" onPress={() => router.back()} />
                <View style={styles.footerMain}>
                  <Button
                    title="APPT_COMPLETE_VISIT"
                    isFullWidth
                    isLoading={visit.isSubmitting}
                    onPress={() => visit.submit()}
                  />
                </View>
              </View>
            </Fragment>
          ))}
      </QueryState>
    </ScreenWrapper>
  );
}
