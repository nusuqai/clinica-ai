import api from '@/apis';
import {
  DataReportSettings,
  ExportFileResponse,
  PatientsExportParams,
  ReportsOverview,
  ReportsOverviewParams,
  UpdateDataReportSettingsBody,
} from '@/apis/@types/reports';

/** Clinic reports, patients export and the daily WhatsApp data report (permission `reports`). */
export const reportsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getReportsOverview: build.query<ReportsOverview, ReportsOverviewParams>({
      query: (params) => ({ url: '/reports/overview', method: 'GET', params }),
      providesTags: ['Report'],
    }),

    /** Generates the patients Excel file and returns a signed URL to download it. */
    exportPatients: build.mutation<ExportFileResponse, PatientsExportParams>({
      query: (body) => ({ url: '/reports/patients-export', method: 'POST', body }),
    }),

    getDataReportSettings: build.query<DataReportSettings, void>({
      query: () => ({ url: '/reports/daily-whatsapp', method: 'GET' }),
      providesTags: ['ReportSettings'],
    }),

    updateDataReportSettings: build.mutation<DataReportSettings, UpdateDataReportSettingsBody>({
      query: (body) => ({ url: '/reports/daily-whatsapp', method: 'PUT', body }),
      invalidatesTags: ['ReportSettings'],
    }),
  }),
});

export const {
  useGetReportsOverviewQuery,
  useExportPatientsMutation,
  useGetDataReportSettingsQuery,
  useUpdateDataReportSettingsMutation,
} = reportsApi;
