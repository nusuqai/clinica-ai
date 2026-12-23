import { View } from 'react-native';
import { t } from 'i18next';
import { useGetBranchOptionsQuery, useGetDoctorOptionsQuery } from '@/apis/services/lookups';
import { Button, DateField, DropDown } from '@/components/shared/ui';
import { AppointmentFiltersProps } from './types';
import styles from './styles';

const ALL = '';

/** Doctor / branch / date filters for the appointment lists. Branch shows only with 2+ branches. */
export default function AppointmentFilters({
  value,
  onChange,
  isDateOnly = false,
}: AppointmentFiltersProps) {
  const doctors = useGetDoctorOptionsQuery(undefined, { skip: isDateOnly });
  const branches = useGetBranchOptionsQuery(undefined, { skip: isDateOnly });
  const hasFilters = !!value.doctorId || !!value.branchId || !!value.date;

  const doctorOptions = [
    { label: t('ALL_DOCTORS'), value: ALL },
    ...(doctors.data ?? []).map((doctor) => ({
      label: doctor.specialtyName
        ? `${doctor.fullName} · ${doctor.specialtyName}`
        : doctor.fullName,
      value: doctor.id,
    })),
  ];
  const branchOptions = [
    { label: t('ALL_BRANCHES'), value: ALL },
    ...(branches.data ?? []).map((branch) => ({ label: branch.name, value: branch.id })),
  ];

  return (
    <View style={styles.panel}>
      {!isDateOnly && (
        <DropDown
          InputLabel="DOCTOR"
          data={doctorOptions}
          inputValue={value.doctorId ?? ALL}
          isLoading={doctors.isLoading}
          onChange={(next) => onChange({ ...value, doctorId: next ? String(next) : undefined })}
        />
      )}
      {!isDateOnly && (branches.data?.length ?? 0) > 1 && (
        <DropDown
          InputLabel="BRANCH"
          data={branchOptions}
          inputValue={value.branchId ?? ALL}
          onChange={(next) => onChange({ ...value, branchId: next ? String(next) : undefined })}
        />
      )}
      <DateField
        label="DATE"
        placeholder="APPT_ANY_DATE"
        value={value.date ?? null}
        isClearable
        onChange={(date) => onChange({ ...value, date: date ?? undefined })}
      />
      {hasFilters && (
        <View style={styles.clear}>
          <Button
            title="APPT_CLEAR_FILTERS"
            variant="ghost"
            size="sm"
            onPress={() => onChange({})}
          />
        </View>
      )}
    </View>
  );
}
