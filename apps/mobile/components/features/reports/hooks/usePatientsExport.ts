import { useCallback, useState } from 'react';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { t } from 'i18next';
import { AppointmentStatus } from '@/apis/@types/common';
import { PatientOption } from '@/apis/services/patients/types';
import { PatientsExportParams } from '@/apis/services/reports/types';
import { useExportPatientsMutation } from '@/apis/services/reports';
import HandleErrors from '@/utils/handleErrors';
import showSuccessMsg from '@/utils/showSuccessMsg';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export interface PatientsExportFilters {
  from: string | null;
  to: string | null;
  /** '' = all. */
  branchId: string;
  doctorId: string;
  specialtyId: string;
  serviceId: string;
  status: AppointmentStatus | '';
  patient: PatientOption | null;
}

const EMPTY_FILTERS: PatientsExportFilters = {
  from: null,
  to: null,
  branchId: '',
  doctorId: '',
  specialtyId: '',
  serviceId: '',
  status: '',
  patient: null,
};

const toParams = (filters: PatientsExportFilters): PatientsExportParams => ({
  from: filters.from ?? undefined,
  to: filters.to ?? undefined,
  branchId: filters.branchId || undefined,
  doctorId: filters.doctorId || undefined,
  specialtyId: filters.specialtyId || undefined,
  serviceId: filters.serviceId || undefined,
  status: filters.status || undefined,
  patientId: filters.patient?.id,
});

/** Patients Excel export: filter state, file generation, download and the share sheet. */
export default function usePatientsExport() {
  const [filters, setFilters] = useState<PatientsExportFilters>(EMPTY_FILTERS);
  const [isSaving, setIsSaving] = useState(false);
  const [exportPatients, { isLoading: isGenerating }] = useExportPatientsMutation();

  const setFilter = useCallback(
    <K extends keyof PatientsExportFilters>(key: K, value: PatientsExportFilters[K]) =>
      setFilters((current) => ({ ...current, [key]: value })),
    []
  );

  const isRangeInvalid = !!filters.from && !!filters.to && filters.from > filters.to;

  const download = useCallback(async () => {
    if (isRangeInvalid) return;
    let fileUrl: string;
    let fileName: string;
    try {
      const result = await exportPatients(toParams(filters)).unwrap();
      fileUrl = result.url;
      fileName = result.fileName || `patients-${Date.now()}.xlsx`;
    } catch {
      // The error toast is shown by the API error middleware.
      return;
    }

    setIsSaving(true);
    try {
      const file = await File.downloadFileAsync(fileUrl, new File(Paths.cache, fileName), {
        idempotent: true,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: XLSX_MIME,
          UTI: 'org.openxmlformats.spreadsheetml.sheet',
          dialogTitle: t('REPORTS_EXPORT_SHARE_TITLE'),
        });
      } else {
        showSuccessMsg({ msg: t('REPORTS_EXPORT_SAVED') });
      }
    } catch {
      HandleErrors(t('REPORTS_EXPORT_DOWNLOAD_FAILED'));
    } finally {
      setIsSaving(false);
    }
  }, [exportPatients, filters, isRangeInvalid]);

  return {
    filters,
    setFilter,
    reset: () => setFilters(EMPTY_FILTERS),
    download,
    isRangeInvalid,
    isDownloading: isGenerating || isSaving,
  };
}
