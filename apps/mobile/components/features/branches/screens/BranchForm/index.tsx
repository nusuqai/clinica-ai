import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Controller, useWatch } from 'react-hook-form';
import { useGetBranchQuery } from '@/apis/services/branches';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  EmptyState,
  FormInput,
  FormSwitch,
  Icon,
  ListSkeleton,
  QueryState,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import HoursEditor, { areHoursValid } from '../../components/HoursEditor';
import PhonesEditor, { arePhonesValid } from '../../components/PhonesEditor';
import useBranchForm from '../../hooks/useBranchForm';
import styles from './styles';

/** Branch details, phones and weekly hours. New branches need `clinic`. */
export default function BranchForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const { can } = useSession();
  const hasAccess = isEdit ? can('clinic') || can('branches') : can('clinic');
  const branchQuery = useGetBranchQuery(id ?? '', { skip: !isEdit || !hasAccess });
  const { control, submit, isSubmitting } = useBranchForm({ branch: branchQuery.data });
  const hasParking = useWatch({ control, name: 'hasParking' });

  if (!hasAccess) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="lock"
          title="BRANCH_NO_ACCESS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      {isEdit && !!branchQuery.data && <Stack.Screen options={{ title: branchQuery.data.name }} />}
      <QueryState
        isLoading={isEdit && branchQuery.isLoading}
        isError={isEdit && branchQuery.isError}
        onRetry={branchQuery.refetch}
        loading={<ListSkeleton rows={5} variant="row" hasAvatar={false} />}
      >
        <View style={styles.sections}>
          <SectionCard title="BRANCH_SECTION_DETAILS">
            <View style={styles.fields}>
              <FormInput
                control={control}
                name="name"
                label="BRANCH_NAME"
                placeholder="BRANCH_NAME_PLACEHOLDER"
                rules={{ required: 'FIELD_REQUIRED' }}
              />
              <FormInput
                control={control}
                name="address"
                label="BRANCH_ADDRESS"
                placeholder="BRANCH_ADDRESS_PLACEHOLDER"
                isOptional
                prefix={<Icon name="mapPin" size={18} color="caption" />}
              />
              <FormInput
                control={control}
                name="mapsUrl"
                label="BRANCH_MAPS_URL"
                placeholder="BRANCH_MAPS_URL_PLACEHOLDER"
                keyboardType="url"
                autoCapitalize="none"
                isOptional
                inputStyle={styles.ltr}
                prefix={<Icon name="link" size={18} color="caption" />}
              />
              <FormInput
                control={control}
                name="nearestLandmark"
                label="BRANCH_LANDMARK"
                placeholder="BRANCH_LANDMARK_PLACEHOLDER"
                isOptional
              />
              <FormInput
                control={control}
                name="directions"
                label="BRANCH_DIRECTIONS"
                placeholder="BRANCH_DIRECTIONS_PLACEHOLDER"
                isOptional
                multiline
                inputStyle={styles.multiline}
              />
              <FormSwitch control={control} name="hasParking" label="BRANCH_PARKING" />
              {hasParking && (
                <FormInput
                  control={control}
                  name="parkingInfo"
                  label="BRANCH_PARKING_INFO"
                  placeholder="BRANCH_PARKING_INFO_PLACEHOLDER"
                  isOptional
                />
              )}
            </View>
          </SectionCard>

          <SectionCard title="BRANCH_SECTION_PHONES">
            <Controller
              control={control}
              name="phones"
              rules={{
                validate: (phones) => arePhonesValid(phones) || 'BRANCH_PHONE_NUMBER_REQUIRED',
              }}
              render={({ field: { value, onChange }, fieldState }) => (
                <PhonesEditor value={value} onChange={onChange} error={fieldState.error?.message} />
              )}
            />
          </SectionCard>

          <SectionCard title="BRANCH_SECTION_HOURS" subtitle="BRANCH_HOURS_HINT">
            <Controller
              control={control}
              name="hours"
              rules={{ validate: (hours) => areHoursValid(hours) || 'BRANCH_HOURS_INVALID' }}
              render={({ field: { value, onChange }, fieldState }) => (
                <HoursEditor value={value} onChange={onChange} error={fieldState.error?.message} />
              )}
            />
          </SectionCard>

          <Button
            title={isEdit ? 'SAVE_CHANGES' : 'BRANCH_ADD'}
            onPress={() => submit()}
            isLoading={isSubmitting}
          />
        </View>
      </QueryState>
    </ScreenWrapper>
  );
}
