import { Fragment, useMemo } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Controller } from 'react-hook-form';
import { t } from 'i18next';
import { useGetDoctorQuery } from '@/apis/services/doctors';
import { useGetBranchOptionsQuery, useGetSpecialtyOptionsQuery } from '@/apis/services/lookups';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  DropDown,
  EmptyState,
  FormDropDown,
  FormInput,
  FormSwitch,
  ListSkeleton,
  QueryState,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import CheckRow from '../../components/CheckRow';
import { DOCTOR_SEX_LABELS, DOCTOR_TITLE_LABELS, DOCTOR_TITLES, toOptions } from '../../constants';
import useDoctorForm from '../../hooks/useDoctorForm';
import styles from './styles';

/** Picking this option opens "new specialty" instead of selecting it. */
const NEW_SPECIALTY = '__new__';

/** Add a doctor (`/doctors/new`) or edit one (`/doctors/[id]/edit`). */
export default function DoctorForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const { can } = useSession();
  const canManage = can('doctors');
  const doctorQuery = useGetDoctorQuery(id ?? '', { skip: !isEdit || !canManage });
  const specialtiesQuery = useGetSpecialtyOptionsQuery(undefined, { skip: !canManage });
  const branchesQuery = useGetBranchOptionsQuery(undefined, { skip: !canManage });
  const { control, submit, addSpecialty, toggleBranch, isCreatingSpecialty, isSubmitting } =
    useDoctorForm({ doctor: doctorQuery.data });

  const titleOptions = useMemo(() => toOptions(DOCTOR_TITLES, DOCTOR_TITLE_LABELS), []);
  const sexOptions = useMemo(() => toOptions(['MALE', 'FEMALE'], DOCTOR_SEX_LABELS), []);
  const specialtyOptions = useMemo(
    () => [
      ...(specialtiesQuery.data ?? []).map((item) => ({ label: item.name, value: item.id })),
      { label: t('DOCTORS_NEW_SPECIALTY_OPTION'), value: NEW_SPECIALTY },
    ],
    [specialtiesQuery.data]
  );
  const branches = branchesQuery.data ?? [];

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
        isLoading={isEdit && doctorQuery.isLoading}
        isError={isEdit && doctorQuery.isError}
        onRetry={doctorQuery.refetch}
        loading={<ListSkeleton rows={4} variant="row" hasAvatar={false} />}
      >
        <SectionCard title="DOCTORS_SECTION_BASICS">
          <View style={styles.fields}>
            <FormInput
              control={control}
              name="fullName"
              label="FULL_NAME"
              placeholder="DOCTORS_FULL_NAME_PLACEHOLDER"
              rules={{ required: 'FIELD_REQUIRED' }}
              autoCapitalize="words"
            />
            <FormDropDown
              control={control}
              name="title"
              data={titleOptions}
              InputLabel="DOCTORS_TITLE_LABEL"
              InputPlaceholder="CHOOSE"
            />
            <FormDropDown
              control={control}
              name="sex"
              data={sexOptions}
              InputLabel="DOCTORS_SEX_LABEL"
              InputPlaceholder="CHOOSE"
            />
            <Controller
              control={control}
              name="specialtyId"
              render={({ field: { value, onChange } }) => (
                <DropDown
                  data={specialtyOptions}
                  inputValue={value}
                  isLoading={specialtiesQuery.isLoading || isCreatingSpecialty}
                  InputLabel="DOCTORS_SPECIALTY_LABEL"
                  InputPlaceholder="CHOOSE"
                  onChange={(next) => {
                    if (next === NEW_SPECIALTY) {
                      addSpecialty();
                      return;
                    }
                    onChange(next ? String(next) : '');
                  }}
                />
              )}
            />
            <FormInput
              control={control}
              name="yearsOfExperience"
              label="DOCTORS_YEARS_OF_EXPERIENCE"
              placeholder="DOCTORS_YEARS_PLACEHOLDER"
              keyboardType="number-pad"
              isOptional
              rules={{
                validate: (value: string) =>
                  !value || /^\d{1,2}$/.test(value.trim()) || 'DOCTORS_INVALID_YEARS',
              }}
            />
          </View>
        </SectionCard>

        <SectionCard title="DOCTORS_SECTION_BOOKING">
          <FormSwitch
            control={control}
            name="requiresAdvanceBooking"
            label="DOCTORS_REQUIRES_ADVANCE_BOOKING"
            description="DOCTORS_REQUIRES_ADVANCE_BOOKING_HINT"
          />
          <FormSwitch
            control={control}
            name="acceptsChildren"
            label="DOCTORS_ACCEPTS_CHILDREN_LABEL"
          />
        </SectionCard>

        <SectionCard title="DOCTORS_SECTION_PROFILE">
          <View style={styles.fields}>
            <FormInput
              control={control}
              name="qualifications"
              label="DOCTORS_QUALIFICATIONS"
              placeholder="DOCTORS_QUALIFICATIONS_PLACEHOLDER"
              isOptional
              multiline
              inputStyle={styles.multiline}
            />
            <FormInput
              control={control}
              name="expertiseAreas"
              label="DOCTORS_EXPERTISE_AREAS"
              placeholder="DOCTORS_EXPERTISE_PLACEHOLDER"
              isOptional
              multiline
              inputStyle={styles.multiline}
            />
            <FormInput
              control={control}
              name="bio"
              label="DOCTORS_BIO"
              placeholder="DOCTORS_BIO_PLACEHOLDER"
              isOptional
              multiline
              inputStyle={styles.multiline}
            />
          </View>
        </SectionCard>

        {branches.length > 0 && (
          <SectionCard title="DOCTORS_BRANCHES" subtitle="DOCTORS_BRANCHES_HINT">
            <Controller
              control={control}
              name="branchIds"
              render={({ field: { value } }) => (
                <View>
                  {branches.map((branch, index) => (
                    <Fragment key={branch.id}>
                      {index > 0 && <View style={styles.divider} />}
                      <CheckRow
                        label={branch.name}
                        description={branch.isMain ? t('DOCTORS_MAIN_BRANCH') : undefined}
                        checked={value.includes(branch.id)}
                        onToggle={() => toggleBranch(branch.id)}
                      />
                    </Fragment>
                  ))}
                </View>
              )}
            />
          </SectionCard>
        )}

        {!isEdit && (
          <Text variant="sm" color="caption">
            DOCTORS_RULES_AFTER_SAVE_HINT
          </Text>
        )}
        <Button
          title={isEdit ? 'SAVE_CHANGES' : 'DOCTORS_ADD'}
          onPress={() => submit()}
          isLoading={isSubmitting}
        />
      </QueryState>
    </ScreenWrapper>
  );
}
