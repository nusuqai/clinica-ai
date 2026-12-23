import { View } from 'react-native';
import { useGetDoctorOptionsQuery } from '@/apis/services/lookups';
import { ChipGroup, EmptyState, ErrorState, ListSkeleton, Text } from '@/components/shared/ui';
import SelectableRow from '../SelectableRow';
import { BookingDoctorStepProps } from './types';
import styles from './styles';

/** Step 2: the branch (when the clinic has several) and the doctor. */
export default function BookingDoctorStep({ values, branches, setValue }: BookingDoctorStepProps) {
  const doctors = useGetDoctorOptionsQuery({ activeOnly: true });

  const selectDoctor = (doctorId: string) => {
    if (doctorId === values.doctorId) return;
    setValue('doctorId', doctorId);
    // Services and times depend on the doctor.
    setValue('items', []);
    setValue('date', null);
    setValue('slotId', null);
    setValue('scheduledTime', null);
  };

  const selectBranch = (branchId: string) => {
    setValue('branchId', branchId);
    setValue('date', null);
    setValue('slotId', null);
  };

  return (
    <View style={styles.container}>
      {branches.length > 1 && (
        <View style={styles.group}>
          <Text variant="md" fontFamily="font600">
            APPT_CHOOSE_BRANCH
          </Text>
          <ChipGroup
            isScrollable={false}
            options={branches.map((branch) => ({
              value: branch.id,
              label: branch.name,
              autoTranslate: false,
            }))}
            value={values.branchId ?? ''}
            onChange={selectBranch}
          />
        </View>
      )}
      <View style={styles.group}>
        <Text variant="md" fontFamily="font600">
          APPT_CHOOSE_DOCTOR
        </Text>
        {doctors.isLoading ? (
          <ListSkeleton rows={3} variant="row" />
        ) : doctors.isError ? (
          <ErrorState isCompact onRetry={doctors.refetch} />
        ) : doctors.data?.length ? (
          doctors.data.map((doctor) => (
            <SelectableRow
              key={doctor.id}
              title={doctor.fullName}
              subtitle={doctor.specialtyName ?? undefined}
              isSelected={values.doctorId === doctor.id}
              onPress={() => selectDoctor(doctor.id)}
            />
          ))
        ) : (
          <EmptyState isCompact icon="stethoscope" title="APPT_NO_DOCTORS" />
        )}
      </View>
    </View>
  );
}
