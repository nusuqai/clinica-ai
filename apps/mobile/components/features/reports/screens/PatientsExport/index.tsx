import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { t } from 'i18next';
import { APPOINTMENT_STATUSES, AppointmentStatus, DataReportCoverage } from '@/apis/@types/common';
import {
  useGetBranchOptionsQuery,
  useGetDoctorOptionsQuery,
  useGetServiceOptionsQuery,
  useGetSpecialtyOptionsQuery,
} from '@/apis/services/lookups';
import { useSearchPatientsQuery } from '@/apis/services/patients';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  DateField,
  DropDown,
  EmptyState,
  Icon,
  IconButton,
  ListRow,
  ListSkeleton,
  QueryState,
  SearchBar,
  SegmentedControl,
  SwitchRow,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { APPOINTMENT_STATUS_META } from '@/constants/StatusMeta';
import useSession from '@/hooks/useSession';
import RecipientsPicker from '../../components/RecipientsPicker';
import useDataReportSettingsForm from '../../hooks/useDataReportSettingsForm';
import usePatientsExport from '../../hooks/usePatientsExport';
import styles from './styles';

const COVERAGE_OPTIONS: { value: DataReportCoverage; label: string }[] = [
  { value: 'TODAY', label: 'TODAY' },
  { value: 'YESTERDAY', label: 'YESTERDAY' },
];

const asString = (value: unknown) => (value === null || value === undefined ? '' : String(value));

function ExportSection() {
  const { filters, setFilter, reset, download, isRangeInvalid, isDownloading } =
    usePatientsExport();
  const branches = useGetBranchOptionsQuery();
  const doctors = useGetDoctorOptionsQuery();
  const specialties = useGetSpecialtyOptionsQuery();
  const services = useGetServiceOptionsQuery();
  const [patientSearch, setPatientSearch] = useState('');
  const patientResults = useSearchPatientsQuery(patientSearch, {
    skip: patientSearch.trim().length < 2 || !!filters.patient,
  });

  const options = useMemo(
    () => ({
      branches: [
        { label: t('ALL_BRANCHES'), value: '' },
        ...(branches.data ?? []).map((item) => ({ label: item.name, value: item.id })),
      ],
      doctors: [
        { label: t('ALL_DOCTORS'), value: '' },
        ...(doctors.data ?? []).map((item) => ({ label: item.fullName, value: item.id })),
      ],
      specialties: [
        { label: t('ALL'), value: '' },
        ...(specialties.data ?? []).map((item) => ({ label: item.name, value: item.id })),
      ],
      services: [
        { label: t('ALL'), value: '' },
        ...(services.data ?? []).map((item) => ({ label: item.name, value: item.id })),
      ],
      statuses: [
        { label: t('ALL'), value: '' },
        ...APPOINTMENT_STATUSES.map((status) => ({
          label: t(APPOINTMENT_STATUS_META[status].label),
          value: status,
        })),
      ],
    }),
    [branches.data, doctors.data, specialties.data, services.data]
  );

  return (
    <SectionCard
      title="REPORTS_EXPORT_TITLE"
      subtitle="REPORTS_EXPORT_SUBTITLE"
      action={{ title: 'CLEAR', icon: 'undo2', onPress: reset }}
    >
      <View style={styles.fields}>
        <View style={styles.row}>
          <View style={styles.half}>
            <DateField
              label="FROM"
              value={filters.from}
              onChange={(value) => setFilter('from', value)}
              isClearable
              isOptional
            />
          </View>
          <View style={styles.half}>
            <DateField
              label="TO"
              value={filters.to}
              onChange={(value) => setFilter('to', value)}
              isClearable
              isOptional
              error={isRangeInvalid ? 'REPORTS_INVALID_RANGE' : undefined}
            />
          </View>
        </View>
        <DropDown
          InputLabel="BRANCH"
          data={options.branches}
          inputValue={filters.branchId}
          isLoading={branches.isLoading}
          onChange={(value) => setFilter('branchId', asString(value))}
        />
        <DropDown
          InputLabel="DOCTOR"
          data={options.doctors}
          inputValue={filters.doctorId}
          isLoading={doctors.isLoading}
          onChange={(value) => setFilter('doctorId', asString(value))}
        />
        <DropDown
          InputLabel="REPORTS_SPECIALTY"
          data={options.specialties}
          inputValue={filters.specialtyId}
          isLoading={specialties.isLoading}
          onChange={(value) => setFilter('specialtyId', asString(value))}
        />
        <DropDown
          InputLabel="REPORTS_SERVICE"
          data={options.services}
          inputValue={filters.serviceId}
          isLoading={services.isLoading}
          onChange={(value) => setFilter('serviceId', asString(value))}
        />
        <DropDown
          InputLabel="REPORTS_APPOINTMENT_STATUS_FILTER"
          data={options.statuses}
          inputValue={filters.status}
          onChange={(value) => setFilter('status', asString(value) as AppointmentStatus | '')}
        />

        <View style={styles.patientBlock}>
          <Text variant="sm" color="body">
            REPORTS_SPECIFIC_PATIENT
          </Text>
          {filters.patient ? (
            <View style={styles.selectedPatient}>
              <ListRow
                title={filters.patient.fullName}
                subtitle={filters.patient.phone ?? undefined}
                leading={<Icon name="user" size={18} color="action" />}
                trailing={
                  <IconButton
                    icon="closeIcon"
                    accessibilityLabel="CLEAR"
                    onPress={() => setFilter('patient', null)}
                  />
                }
              />
            </View>
          ) : (
            <View style={styles.patientSearch}>
              <SearchBar placeholder="SEARCH_PATIENTS_PLACEHOLDER" onSearch={setPatientSearch} />
              {patientSearch.trim().length >= 2 && (
                <QueryState
                  isCompact
                  isLoading={patientResults.isFetching}
                  isError={patientResults.isError}
                  onRetry={patientResults.refetch}
                  isEmpty={!patientResults.data?.length}
                  loading={<ListSkeleton rows={2} variant="row" />}
                  empty={<EmptyState isCompact icon="search" title="NO_MATCHING_PATIENTS" />}
                >
                  {(patientResults.data ?? []).slice(0, 6).map((patient) => (
                    <ListRow
                      key={patient.id}
                      title={patient.fullName}
                      subtitle={patient.phone ?? undefined}
                      onPress={() => setFilter('patient', patient)}
                    />
                  ))}
                </QueryState>
              )}
            </View>
          )}
        </View>

        <Button
          title="REPORTS_DOWNLOAD_FILE"
          prefix={<Icon name="download" size={18} color="onAction" />}
          onPress={() => download()}
          isLoading={isDownloading}
          disabled={isRangeInvalid}
        />
      </View>
    </SectionCard>
  );
}

function DailyReportSection() {
  const { query, values, setValue, toggleRecipient, isMissingRecipients, save, isSaving } =
    useDataReportSettingsForm({});

  return (
    <SectionCard title="REPORTS_DAILY_TITLE" subtitle="REPORTS_DAILY_SUBTITLE">
      <QueryState
        isCompact
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={query.refetch}
        loading={<ListSkeleton rows={3} variant="row" hasAvatar={false} />}
      >
        <View style={styles.fields}>
          <SwitchRow
            label="REPORTS_DAILY_ENABLED"
            description="REPORTS_DAILY_ENABLED_HINT"
            value={values.enabled}
            onValueChange={(value) => setValue('enabled', value)}
          />
          <DateField
            mode="time"
            label="REPORTS_SEND_TIME"
            value={values.sendTime}
            onChange={(value) => setValue('sendTime', value ?? '21:00')}
            disabled={!values.enabled}
          />
          <View style={styles.patientBlock}>
            <Text variant="sm" color="body">
              REPORTS_COVERAGE
            </Text>
            <SegmentedControl
              options={COVERAGE_OPTIONS}
              value={values.coverage}
              onChange={(value) => setValue('coverage', value)}
            />
          </View>
          <View style={styles.patientBlock}>
            <Text variant="sm" color="body">
              REPORTS_RECIPIENTS
            </Text>
            <RecipientsPicker
              candidates={query.data?.candidates ?? []}
              selectedIds={values.recipientIds}
              onToggle={toggleRecipient}
            />
            {isMissingRecipients && (
              <Text variant="xsm" color="danger">
                REPORTS_RECIPIENTS_REQUIRED
              </Text>
            )}
          </View>
          <Button
            title="SAVE_CHANGES"
            onPress={() => save()}
            isLoading={isSaving}
            disabled={isMissingRecipients}
          />
        </View>
      </QueryState>
    </SectionCard>
  );
}

/** Patients Excel export with filters + the daily WhatsApp data report settings. */
export default function PatientsExport() {
  const { can } = useSession();
  const canView = can('reports');

  if (!canView) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="shieldCheck"
          title="NO_PERMISSIONS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <ExportSection />
      <DailyReportSection />
    </ScreenWrapper>
  );
}
