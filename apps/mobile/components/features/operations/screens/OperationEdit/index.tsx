import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Controller, useWatch } from 'react-hook-form';
import { useGetOperationQuery } from '@/apis/services/operations';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  EmptyState,
  FormDropDown,
  FormInput,
  FormSwitch,
  ListSkeleton,
  QueryState,
  SegmentedControl,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import { PLACE_OPTIONS } from '../../constants';
import useOperationEditForm from '../../hooks/useOperationEditForm';
import useOperationOptions from '../../hooks/useOperationOptions';
import styles from './styles';

/** "تعديل البيانات" (`/operations/[id]/edit`). */
export default function OperationEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useSession();
  const canManage = can('operations');
  const { data, isLoading, isError, refetch } = useGetOperationQuery(id, { skip: !canManage });
  const { control, submit, isSubmitting } = useOperationEditForm({ operation: data });
  const options = useOperationOptions({ withCoordinators: true });
  const placeType = useWatch({ control, name: 'placeType' });

  if (!canManage) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="lock"
          title="OPS_NO_ACCESS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<ListSkeleton rows={5} variant="row" hasAvatar={false} />}
      >
        <View style={styles.sections}>
          <SectionCard title="OPS_SECTION_OPERATION">
            <View style={styles.fields}>
              <FormInput
                control={control}
                name="name"
                label="OPS_OPERATION_NAME"
                placeholder="OPS_OPERATION_NAME_PLACEHOLDER"
                rules={{ required: 'FIELD_REQUIRED' }}
              />
              <FormDropDown
                control={control}
                name="serviceId"
                data={options.serviceOptions}
                isLoading={options.isLoadingServices}
                InputLabel="OPS_LINKED_SERVICE"
                InputPlaceholder="OPS_OPERATION_TYPE_PLACEHOLDER"
              />
              <FormDropDown
                control={control}
                name="doctorId"
                data={options.doctorOptions}
                isLoading={options.isLoadingDoctors}
                InputLabel="OPS_SURGEON"
                InputPlaceholder="OPS_SURGEON_PLACEHOLDER"
              />
              <FormInput
                control={control}
                name="anesthesia"
                label="OPS_ANESTHESIA"
                placeholder="OPS_ANESTHESIA_PLACEHOLDER"
                isOptional
              />
              <FormInput
                control={control}
                name="durationMin"
                label="DURATION_MINUTES"
                placeholder="OPS_DURATION_PLACEHOLDER"
                keyboardType="number-pad"
                isOptional
                rules={{
                  validate: (value: string) =>
                    !value ||
                    (Number.isInteger(Number(value)) && Number(value) > 0) ||
                    'OPS_INVALID_DURATION',
                }}
              />
            </View>
          </SectionCard>

          <SectionCard title="OPS_PLACE">
            <View style={styles.fields}>
              <Controller
                control={control}
                name="placeType"
                render={({ field: { value, onChange } }) => (
                  <SegmentedControl options={PLACE_OPTIONS} value={value} onChange={onChange} />
                )}
              />
              {placeType === 'BRANCH' ? (
                <FormDropDown
                  control={control}
                  name="branchId"
                  data={options.branchOptions}
                  isLoading={options.isLoadingBranches}
                  InputLabel="BRANCH"
                  InputPlaceholder="OPS_BRANCH_PLACEHOLDER"
                />
              ) : (
                <FormInput
                  control={control}
                  name="hospitalName"
                  label="OPS_HOSPITAL_NAME"
                  placeholder="OPS_HOSPITAL_NAME_PLACEHOLDER"
                  rules={{ required: 'FIELD_REQUIRED' }}
                />
              )}
            </View>
          </SectionCard>

          <SectionCard title="OPS_SECTION_MORE">
            <View style={styles.fields}>
              <FormInput
                control={control}
                name="price"
                label="OPS_AGREED_PRICE"
                placeholder="OPS_PRICE_PLACEHOLDER"
                isPlaceholderDotsHidden
                keyboardType="decimal-pad"
                isOptional
                rules={{
                  validate: (value: string) =>
                    !value.trim() || Number(value) >= 0 || 'OPS_INVALID_AMOUNT',
                }}
                suffix={
                  <Text variant="sm" color="caption">
                    CURRENCY_SHORT
                  </Text>
                }
              />
              <FormDropDown
                control={control}
                name="coordinatorId"
                data={options.coordinatorOptions}
                isLoading={options.isLoadingMembers}
                InputLabel="OPS_COORDINATOR"
                InputPlaceholder="OPS_COORDINATOR_PLACEHOLDER"
              />
              <FormSwitch
                control={control}
                name="consentSigned"
                label="OPS_CONSENT_SIGNED_SWITCH"
              />
              <FormSwitch
                control={control}
                name="blockSchedule"
                label="OPS_BLOCK_SCHEDULE"
                description="OPS_BLOCK_SCHEDULE_HINT"
              />
              <FormInput
                control={control}
                name="notes"
                label="OPS_INTERNAL_NOTES"
                placeholder="OPS_INTERNAL_NOTES_PLACEHOLDER"
                isOptional
                multiline
                inputStyle={styles.multiline}
              />
            </View>
          </SectionCard>

          <Button title="SAVE_CHANGES" onPress={() => submit()} isLoading={isSubmitting} />
        </View>
      </QueryState>
    </ScreenWrapper>
  );
}
