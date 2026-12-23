import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Controller } from 'react-hook-form';
import { DAYS_OF_WEEK } from '@/apis/@types/common';
import { useGetAvailabilityRulesQuery } from '@/apis/services/doctors';
import { useGetBranchOptionsQuery, useGetServiceOptionsQuery } from '@/apis/services/lookups';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  ChipGroup,
  ChipOption,
  DateField,
  EmptyState,
  FormDropDown,
  FormInput,
  FormSwitch,
  ListSkeleton,
  QueryState,
  RadioButton,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import {
  AVAILABILITY_MODES,
  CAP_TYPE_LABELS,
  CAP_TYPES,
  DAY_LABELS,
  MODE_META,
  QUEUE_MODES,
} from '../../constants';
import useAvailabilityRuleForm from '../../hooks/useAvailabilityRuleForm';
import styles from './styles';

const DAY_OPTIONS: ChipOption[] = DAYS_OF_WEEK.map((day) => ({
  value: day,
  label: DAY_LABELS[day],
}));
const CAP_OPTIONS: ChipOption[] = CAP_TYPES.map((cap) => ({
  value: cap,
  label: CAP_TYPE_LABELS[cap],
}));

const positiveInt = (isRequired: boolean) => (value: string) => {
  if (!value.trim()) return isRequired ? 'FIELD_REQUIRED' : true;
  return /^\d+$/.test(value.trim()) && Number(value) > 0 ? true : 'SCHEDULE_INVALID_NUMBER';
};

/** Add (`/doctors/[id]/rules/new`) or edit (`/doctors/[id]/rules/[ruleId]`) an availability rule. */
export default function AvailabilityRuleForm() {
  const { id: doctorId, ruleId } = useLocalSearchParams<{ id: string; ruleId?: string }>();
  const isEdit = !!ruleId;
  const { user, can } = useSession();
  // Managers, or the doctor editing their own schedule.
  const canManage = can('doctors') || (!!user?.doctorId && user.doctorId === doctorId);

  const rulesQuery = useGetAvailabilityRulesQuery(doctorId, { skip: !isEdit || !canManage });
  const branchesQuery = useGetBranchOptionsQuery(undefined, { skip: !canManage });
  const servicesQuery = useGetServiceOptionsQuery({ doctorId }, { skip: !canManage });
  const rule = rulesQuery.data?.find((item) => item.id === ruleId);

  const { control, mode, capType, submit, validateEndTime, isSubmitting } = useAvailabilityRuleForm(
    { doctorId, rule }
  );

  const branchOptions = useMemo(
    () => (branchesQuery.data ?? []).map((branch) => ({ label: branch.name, value: branch.id })),
    [branchesQuery.data]
  );
  const serviceOptions = useMemo(
    () => (servicesQuery.data ?? []).map((service) => ({ label: service.name, value: service.id })),
    [servicesQuery.data]
  );
  const isQueue = QUEUE_MODES.includes(mode);

  if (!canManage) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState icon="lock" title="DOCTORS_NO_PERMISSION" />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable>
      <QueryState
        isLoading={isEdit && rulesQuery.isLoading}
        isError={isEdit && rulesQuery.isError}
        onRetry={rulesQuery.refetch}
        isEmpty={isEdit && !rule}
        empty={<EmptyState icon="clock" title="SCHEDULE_RULE_NOT_FOUND" />}
        loading={<ListSkeleton rows={4} variant="row" hasAvatar={false} />}
      >
        <SectionCard title="SCHEDULE_SECTION_WHEN">
          <View style={styles.fields}>
            {branchOptions.length > 1 && (
              <FormDropDown
                control={control}
                name="branchId"
                data={branchOptions}
                InputLabel="BRANCH"
                InputPlaceholder="CHOOSE"
                requiredMessage="FIELD_REQUIRED"
              />
            )}
            <View>
              <Text variant="sm" color="body" style={styles.label}>
                SCHEDULE_DAY_OF_WEEK
              </Text>
              <Controller
                control={control}
                name="dayOfWeek"
                render={({ field: { value, onChange } }) => (
                  <ChipGroup
                    options={DAY_OPTIONS}
                    value={value}
                    onChange={onChange}
                    isScrollable={false}
                  />
                )}
              />
            </View>
            <View style={styles.timeRow}>
              <View style={styles.timeField}>
                <Controller
                  control={control}
                  name="startTime"
                  rules={{ validate: (value) => (value ? true : 'FIELD_REQUIRED') }}
                  render={({ field: { value, onChange }, fieldState }) => (
                    <DateField
                      mode="time"
                      label="SCHEDULE_START_TIME"
                      value={value}
                      onChange={onChange}
                      error={fieldState.error?.message}
                    />
                  )}
                />
              </View>
              <View style={styles.timeField}>
                <Controller
                  control={control}
                  name="endTime"
                  rules={{ validate: validateEndTime }}
                  render={({ field: { value, onChange }, fieldState }) => (
                    <DateField
                      mode="time"
                      label="SCHEDULE_END_TIME"
                      value={value}
                      onChange={onChange}
                      error={fieldState.error?.message}
                    />
                  )}
                />
              </View>
            </View>
          </View>
        </SectionCard>

        <SectionCard title="SCHEDULE_SECTION_MODE">
          <Controller
            control={control}
            name="mode"
            render={({ field: { value, onChange } }) => (
              <View style={styles.modes} accessibilityRole="radiogroup">
                {AVAILABILITY_MODES.map((option) => {
                  const isSelected = option === value;
                  return (
                    <Pressable
                      key={option}
                      style={[styles.mode, isSelected && styles.modeSelected]}
                      onPress={() => onChange(option)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                    >
                      <RadioButton selected={isSelected} onPress={() => onChange(option)} />
                      <View style={styles.modeText}>
                        <Text variant="md" fontFamily="font600">
                          {MODE_META[option].label}
                        </Text>
                        <Text variant="xsm" color="caption">
                          {MODE_META[option].hint}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          />
        </SectionCard>

        <SectionCard title="SCHEDULE_SECTION_LIMITS">
          <View style={styles.fields}>
            {mode === 'SLOT_BASED' && (
              <FormInput
                control={control}
                name="slotDurationMin"
                label="SCHEDULE_SLOT_DURATION"
                placeholder="DURATION_MINUTES"
                keyboardType="number-pad"
                rules={{ validate: positiveInt(true) }}
              />
            )}
            {isQueue && (
              <>
                <FormInput
                  control={control}
                  name="estimatedDurationMin"
                  label="SCHEDULE_ESTIMATED_DURATION"
                  placeholder="DURATION_MINUTES"
                  keyboardType="number-pad"
                  rules={{ validate: positiveInt(true) }}
                />
                <View>
                  <Text variant="sm" color="body" style={styles.label}>
                    SCHEDULE_CAP_TYPE
                  </Text>
                  <Controller
                    control={control}
                    name="capType"
                    render={({ field: { value, onChange } }) => (
                      <ChipGroup
                        options={CAP_OPTIONS}
                        value={value}
                        onChange={onChange}
                        isScrollable={false}
                      />
                    )}
                  />
                </View>
                {capType === 'PATIENTS' && (
                  <FormInput
                    control={control}
                    name="dailyCap"
                    label="SCHEDULE_DAILY_CAP"
                    placeholder="SCHEDULE_DAILY_CAP_PLACEHOLDER"
                    keyboardType="number-pad"
                    rules={{ validate: positiveInt(true) }}
                  />
                )}
                {capType === 'MINUTES' && (
                  <FormInput
                    control={control}
                    name="dailyCapMinutes"
                    label="SCHEDULE_DAILY_CAP_MINUTES"
                    placeholder="DURATION_MINUTES"
                    keyboardType="number-pad"
                    rules={{ validate: positiveInt(true) }}
                  />
                )}
              </>
            )}
            {mode === 'DAY_ONLY' && (
              <FormInput
                control={control}
                name="dailyCap"
                label="SCHEDULE_DAILY_CAP"
                placeholder="SCHEDULE_DAILY_CAP_PLACEHOLDER"
                keyboardType="number-pad"
                isOptional
                rules={{ validate: positiveInt(false) }}
              />
            )}
          </View>
        </SectionCard>

        <SectionCard title="SCHEDULE_SECTION_OPTIONS">
          <View style={styles.fields}>
            <FormSwitch
              control={control}
              name="referralOnly"
              label="SCHEDULE_REFERRAL_ONLY"
              description="SCHEDULE_REFERRAL_ONLY_HINT"
            />
            {serviceOptions.length > 0 && (
              <FormDropDown
                control={control}
                name="serviceIds"
                data={serviceOptions}
                isMulti
                InputLabel="SCHEDULE_RESTRICT_SERVICES"
                InputPlaceholder="SCHEDULE_ALL_SERVICES"
              />
            )}
            <FormInput
              control={control}
              name="note"
              label="NOTES"
              placeholder="SCHEDULE_NOTE_PLACEHOLDER"
              isOptional
              multiline
              inputStyle={styles.multiline}
            />
          </View>
        </SectionCard>

        <Button
          title={isEdit ? 'SAVE_CHANGES' : 'SCHEDULE_ADD_RULE'}
          onPress={() => submit()}
          isLoading={isSubmitting}
        />
      </QueryState>
    </ScreenWrapper>
  );
}
