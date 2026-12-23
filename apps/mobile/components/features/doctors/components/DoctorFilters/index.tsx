import { useMemo } from 'react';
import { View } from 'react-native';
import { t } from 'i18next';
import { useGetBranchOptionsQuery, useGetSpecialtyOptionsQuery } from '@/apis/services/lookups';
import { DropDown } from '@/components/shared/ui';
import { DoctorFiltersProps } from './types';
import styles from './styles';

const ALL = '';

/** Specialty and branch dropdowns of the doctors list. */
export default function DoctorFilters({ value, onChange, showBranch = true }: DoctorFiltersProps) {
  const specialties = useGetSpecialtyOptionsQuery();
  const branches = useGetBranchOptionsQuery(undefined, { skip: !showBranch });

  const specialtyItems = useMemo(
    () => [
      { label: t('DOCTORS_ALL_SPECIALTIES'), value: ALL },
      ...(specialties.data ?? []).map((item) => ({ label: item.name, value: item.id })),
    ],
    [specialties.data]
  );
  const branchItems = useMemo(
    () => [
      { label: t('ALL_BRANCHES'), value: ALL },
      ...(branches.data ?? []).map((item) => ({ label: item.name, value: item.id })),
    ],
    [branches.data]
  );

  return (
    <View style={styles.row}>
      <View style={styles.field}>
        <DropDown
          data={specialtyItems}
          inputValue={value.specialtyId}
          isLoading={specialties.isLoading}
          InputPlaceholder="DOCTORS_ALL_SPECIALTIES"
          onChange={(next) => onChange({ ...value, specialtyId: next ? String(next) : ALL })}
        />
      </View>
      {showBranch && (branches.data?.length ?? 0) > 1 && (
        <View style={styles.field}>
          <DropDown
            data={branchItems}
            inputValue={value.branchId}
            isLoading={branches.isLoading}
            InputPlaceholder="ALL_BRANCHES"
            onChange={(next) => onChange({ ...value, branchId: next ? String(next) : ALL })}
          />
        </View>
      )}
    </View>
  );
}
