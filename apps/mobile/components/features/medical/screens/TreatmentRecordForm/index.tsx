import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Controller } from 'react-hook-form';
import { useGetAppointmentQuery } from '@/apis/services/appointments';
import { useGetTreatmentRecordQuery } from '@/apis/services/medical';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  DateField,
  EmptyState,
  FormInput,
  ListSkeleton,
  QueryState,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import PrescriptionsFields from '../../components/PrescriptionsFields';
import ProceduresFields from '../../components/ProceduresFields';
import useCanManageMedical from '../../hooks/useCanManageMedical';
import useTreatmentRecordForm from '../../hooks/useTreatmentRecordForm';
import styles from './styles';

/**
 * Treatment record form: `/medical/records/new?patientId=&appointmentId=` or
 * `/medical/records/[id]/edit`.
 */
export default function TreatmentRecordForm() {
  const { id, patientId, appointmentId } = useLocalSearchParams<{
    id?: string;
    patientId?: string;
    appointmentId?: string;
  }>();
  const isEdit = !!id;
  const canManage = useCanManageMedical();
  const recordQuery = useGetTreatmentRecordQuery(id ?? '', { skip: !isEdit || !canManage });
  const appointmentQuery = useGetAppointmentQuery(appointmentId ?? '', {
    skip: isEdit || !appointmentId || !canManage,
  });
  const { control, procedures, prescriptions, submit, isSubmitting } = useTreatmentRecordForm({
    record: recordQuery.data,
    patientId,
    appointmentId,
    defaultVisitDate: appointmentQuery.data?.bookingDate,
  });

  if (!canManage) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="lock"
          title="NO_PERMISSIONS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable>
      <QueryState
        isLoading={isEdit && recordQuery.isLoading}
        isError={isEdit && recordQuery.isError}
        onRetry={recordQuery.refetch}
        loading={<ListSkeleton rows={4} variant="row" hasAvatar={false} />}
      >
        <SectionCard title="MED_VISIT_SECTION">
          <View style={styles.fields}>
            <Controller
              control={control}
              name="visitDate"
              rules={{ required: 'FIELD_REQUIRED' }}
              render={({ field, fieldState }) => (
                <DateField
                  label="MED_VISIT_DATE"
                  value={field.value}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                  maximumDate={new Date()}
                />
              )}
            />
            <FormInput
              control={control}
              name="chiefComplaint"
              label="MED_CHIEF_COMPLAINT"
              placeholder="MED_CHIEF_COMPLAINT_PLACEHOLDER"
              isOptional
              multiline
              inputStyle={styles.multiline}
            />
            <FormInput
              control={control}
              name="diagnosis"
              label="MED_DIAGNOSIS"
              placeholder="MED_DIAGNOSIS_PLACEHOLDER"
              isOptional
              multiline
              inputStyle={styles.multiline}
            />
            <FormInput
              control={control}
              name="clinicalNotes"
              label="MED_CLINICAL_NOTES"
              placeholder="MED_CLINICAL_NOTES_PLACEHOLDER"
              isOptional
              multiline
              inputStyle={styles.multiline}
            />
            <Controller
              control={control}
              name="followUpDate"
              render={({ field }) => (
                <DateField
                  label="MED_FOLLOW_UP"
                  value={field.value}
                  onChange={field.onChange}
                  isOptional
                  isClearable
                  minimumDate={new Date()}
                />
              )}
            />
          </View>
        </SectionCard>

        <SectionCard title="MED_PROCEDURES" subtitle="MED_PROCEDURES_HINT">
          <ProceduresFields control={control} fieldArray={procedures} />
        </SectionCard>

        <SectionCard title="MED_PRESCRIPTIONS" subtitle="MED_PRESCRIPTIONS_HINT">
          <PrescriptionsFields control={control} fieldArray={prescriptions} />
        </SectionCard>

        <Button
          title={isEdit ? 'SAVE_CHANGES' : 'MED_SAVE_RECORD'}
          isLoading={isSubmitting}
          onPress={() => submit()}
        />
      </QueryState>
    </ScreenWrapper>
  );
}
