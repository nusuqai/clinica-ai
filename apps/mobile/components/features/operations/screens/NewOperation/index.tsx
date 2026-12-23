import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Controller, useWatch } from 'react-hook-form';
import { useGetPatientQuery } from '@/apis/services/patients';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  EmptyState,
  FormDropDown,
  FormInput,
  ListSkeleton,
  QueryState,
  SegmentedControl,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import PatientPicker from '../../components/PatientPicker';
import { OTHER_SERVICE, PLACE_OPTIONS } from '../../constants';
import useNewOperationForm from '../../hooks/useNewOperationForm';
import useOperationOptions from '../../hooks/useOperationOptions';
import styles from './styles';

/** New surgery case (`/operations/new`, optional `patientId` prefill). */
export default function NewOperation() {
  const { patientId } = useLocalSearchParams<{ patientId?: string }>();
  const { can } = useSession();
  const canManage = can('operations');
  const patientQuery = useGetPatientQuery(patientId ?? '', { skip: !patientId || !canManage });
  const { control, submit, isSubmitting } = useNewOperationForm({ patient: patientQuery.data });
  const options = useOperationOptions({ withOtherService: true });
  const serviceChoice = useWatch({ control, name: 'serviceChoice' });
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
        isLoading={!!patientId && patientQuery.isLoading}
        isError={!!patientId && patientQuery.isError}
        onRetry={patientQuery.refetch}
        loading={<ListSkeleton rows={4} variant="row" hasAvatar={false} />}
      >
        <View style={styles.sections}>
          <SectionCard title="PATIENT">
            <Controller
              control={control}
              name="patient"
              rules={{ validate: (patient) => !!patient || 'OPS_PATIENT_REQUIRED' }}
              render={({ field: { value, onChange }, fieldState }) => (
                <PatientPicker
                  value={value}
                  onChange={onChange}
                  error={fieldState.error?.message}
                />
              )}
            />
          </SectionCard>

          <SectionCard title="OPS_SECTION_OPERATION">
            <View style={styles.fields}>
              <FormDropDown
                control={control}
                name="serviceChoice"
                data={options.serviceOptions}
                isLoading={options.isLoadingServices}
                InputLabel="OPS_OPERATION_TYPE"
                InputPlaceholder="OPS_OPERATION_TYPE_PLACEHOLDER"
                requiredMessage="FIELD_REQUIRED"
              />
              {serviceChoice === OTHER_SERVICE && (
                <FormInput
                  control={control}
                  name="name"
                  label="OPS_OPERATION_NAME"
                  placeholder="OPS_OPERATION_NAME_PLACEHOLDER"
                  rules={{ required: 'FIELD_REQUIRED' }}
                />
              )}
              <FormDropDown
                control={control}
                name="doctorId"
                data={options.doctorOptions}
                isLoading={options.isLoadingDoctors}
                InputLabel="OPS_SURGEON"
                InputPlaceholder="OPS_SURGEON_PLACEHOLDER"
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

          <Button title="OPS_CREATE" onPress={() => submit()} isLoading={isSubmitting} />
        </View>
      </QueryState>
    </ScreenWrapper>
  );
}
