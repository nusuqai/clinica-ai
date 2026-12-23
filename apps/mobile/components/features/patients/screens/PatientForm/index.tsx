import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useWatch } from 'react-hook-form';
import { useGetPatientQuery } from '@/apis/services/patients';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Button, FormInput, Icon, ListSkeleton, QueryState, Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import usePatientForm from '../../hooks/usePatientForm';
import styles from './styles';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Add a patient (`/patients/new`) or edit one (`/patients/[id]/edit`). */
export default function PatientForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const patientQuery = useGetPatientQuery(id ?? '', { skip: !isEdit });
  const { control, submit, isSubmitting, isEmailChangeOfActiveAccount } = usePatientForm({
    patient: patientQuery.data,
  });
  const email = useWatch({ control, name: 'email' });

  return (
    <ScreenWrapper variant="main" isScrollable>
      <QueryState
        isLoading={isEdit && patientQuery.isLoading}
        isError={isEdit && patientQuery.isError}
        onRetry={patientQuery.refetch}
        loading={<ListSkeleton rows={3} variant="row" hasAvatar={false} />}
      >
        <SectionCard>
          <View style={styles.fields}>
            <FormInput
              control={control}
              name="fullName"
              label="FULL_NAME"
              placeholder="FULL_NAME_PLACEHOLDER"
              rules={{ required: 'FIELD_REQUIRED' }}
              autoCapitalize="words"
            />
            <FormInput
              control={control}
              name="phone"
              label="PHONE"
              placeholder="PHONE_PLACEHOLDER"
              keyboardType="phone-pad"
              rules={{ required: 'FIELD_REQUIRED' }}
              prefix={<Icon name="phone" size={18} color="caption" />}
            />
            <FormInput
              control={control}
              name="email"
              label="EMAIL"
              placeholder="EMAIL_PLACEHOLDER"
              keyboardType="email-address"
              isOptional
              rules={{
                validate: (value: string) =>
                  !value || EMAIL_PATTERN.test(value.trim()) || 'INVALID_EMAIL',
              }}
              prefix={<Icon name="mail" size={18} color="caption" />}
            />
            {!isEdit && (
              <Text variant="sm" color="caption">
                PATIENT_EMAIL_INVITE_HINT
              </Text>
            )}
            {isEmailChangeOfActiveAccount(email ?? '') && (
              <View style={styles.warning}>
                <Icon name="circleAlert" size={16} color="warning" />
                <Text variant="sm" color="warning" style={styles.warningText}>
                  PATIENT_EMAIL_CHANGE_WARNING
                </Text>
              </View>
            )}
          </View>
        </SectionCard>
        <Button
          title={isEdit ? 'SAVE_CHANGES' : 'ADD_PATIENT'}
          onPress={() => submit()}
          isLoading={isSubmitting}
        />
      </QueryState>
    </ScreenWrapper>
  );
}
