import { useState } from 'react';
import { View } from 'react-native';
import { useSearchPatientsQuery } from '@/apis/services/patients';
import {
  Avatar,
  Button,
  EmptyState,
  ErrorState,
  FormInput,
  Icon,
  ListRow,
  ListSkeleton,
  SearchBar,
  SegmentedControl,
  Text,
} from '@/components/shared/ui';
import { PatientMode } from '../../hooks/useBookingFlow';
import { BookingPatientStepProps } from './types';
import styles from './styles';

const MIN_SEARCH_LENGTH = 2;

const MODE_OPTIONS: { value: PatientMode; label: string }[] = [
  { value: 'EXISTING', label: 'APPT_EXISTING_PATIENT' },
  { value: 'NEW', label: 'APPT_NEW_PATIENT' },
];

/** Step 1: pick a registered patient, or enter a new one. */
export default function BookingPatientStep({ control, values, setValue }: BookingPatientStepProps) {
  const [search, setSearch] = useState('');
  const isSearchReady = search.trim().length >= MIN_SEARCH_LENGTH;
  const results = useSearchPatientsQuery(search.trim(), { skip: !isSearchReady });

  return (
    <View style={styles.container}>
      <SegmentedControl
        options={MODE_OPTIONS}
        value={values.patientMode}
        onChange={(mode) => setValue('patientMode', mode)}
      />

      {values.patientMode === 'NEW' ? (
        <View style={styles.fields}>
          <FormInput
            control={control}
            name="newPatientName"
            label="FULL_NAME"
            placeholder="FULL_NAME_PLACEHOLDER"
            autoCapitalize="words"
            rules={{ required: 'FIELD_REQUIRED' }}
          />
          <FormInput
            control={control}
            name="newPatientPhone"
            label="PHONE"
            placeholder="PHONE_PLACEHOLDER"
            keyboardType="phone-pad"
            rules={{ required: 'FIELD_REQUIRED' }}
            prefix={<Icon name="phone" size={18} color="caption" />}
          />
        </View>
      ) : values.patient ? (
        <View style={styles.selected}>
          <Avatar name={values.patient.fullName} />
          <View style={styles.selectedBody}>
            <Text variant="lg" autoTranslate={false} numberOfLines={1}>
              {values.patient.fullName}
            </Text>
            {!!values.patient.phone && (
              <Text variant="sm" color="body" autoTranslate={false} style={styles.phone}>
                {values.patient.phone}
              </Text>
            )}
          </View>
          <Button
            size="sm"
            variant="ghost"
            title="APPT_CHANGE"
            onPress={() => setValue('patient', null)}
          />
        </View>
      ) : (
        <View style={styles.results}>
          <SearchBar placeholder="APPT_SEARCH_PATIENT_PLACEHOLDER" onSearch={setSearch} />
          {!isSearchReady ? (
            <EmptyState isCompact icon="search" title="APPT_SEARCH_PATIENT_HINT" />
          ) : results.isLoading || results.isFetching ? (
            <ListSkeleton rows={3} variant="row" />
          ) : results.isError ? (
            <ErrorState isCompact onRetry={results.refetch} />
          ) : results.data?.length ? (
            results.data.map((patient) => (
              <ListRow
                key={patient.id}
                isCard
                leading={<Avatar name={patient.fullName} size={36} />}
                title={patient.fullName}
                subtitle={patient.phone ?? undefined}
                onPress={() => setValue('patient', patient)}
              />
            ))
          ) : (
            <EmptyState
              isCompact
              icon="userPlus"
              title="NO_RESULTS"
              action={{ title: 'APPT_NEW_PATIENT', onPress: () => setValue('patientMode', 'NEW') }}
            />
          )}
        </View>
      )}
    </View>
  );
}
