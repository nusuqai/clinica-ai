import { Fragment, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSearchPatientsQuery } from '@/apis/services/patients';
import { Avatar, Button, ErrorState, ListRow, SearchBar, Text } from '@/components/shared/ui';
import { PatientPickerProps } from './types';
import styles, { SPINNER_COLOR } from './styles';

const MIN_SEARCH_LENGTH = 2;

/** Search the clinic's patients and pick one (required on a new operation). */
export default function PatientPicker({ value, onChange, error }: PatientPickerProps) {
  const [search, setSearch] = useState('');
  const term = search.trim();
  const { data, isFetching, isError, refetch } = useSearchPatientsQuery(term, {
    skip: !!value || term.length < MIN_SEARCH_LENGTH,
  });

  if (value) {
    return (
      <View style={styles.selected}>
        <Avatar name={value.fullName} />
        <View style={styles.flex}>
          <Text variant="md" fontFamily="font600" autoTranslate={false}>
            {value.fullName}
          </Text>
          {!!value.phone && (
            <Text variant="sm" color="caption" autoTranslate={false} style={styles.ltr}>
              {value.phone}
            </Text>
          )}
        </View>
        <Button
          title="OPS_CHANGE_PATIENT"
          variant="ghost"
          size="sm"
          onPress={() => onChange(null)}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SearchBar placeholder="OPS_SEARCH_PATIENT_PLACEHOLDER" onSearch={setSearch} />
      {term.length >= MIN_SEARCH_LENGTH && (
        <View style={styles.results}>
          {isFetching ? (
            <ActivityIndicator size="small" color={SPINNER_COLOR} style={styles.spinner} />
          ) : isError ? (
            <ErrorState isCompact onRetry={refetch} />
          ) : data?.length ? (
            data.map((patient, index) => (
              <Fragment key={patient.id}>
                {index > 0 && <View style={styles.divider} />}
                <ListRow
                  leading={<Avatar name={patient.fullName} size={36} />}
                  title={patient.fullName}
                  subtitle={patient.phone ?? undefined}
                  showChevron={false}
                  onPress={() => onChange(patient)}
                />
              </Fragment>
            ))
          ) : (
            <Text variant="sm" color="caption" style={styles.empty}>
              NO_MATCHING_PATIENTS
            </Text>
          )}
        </View>
      )}
      {!!error && (
        <Text variant="xsm" color="danger">
          {error}
        </Text>
      )}
    </View>
  );
}
