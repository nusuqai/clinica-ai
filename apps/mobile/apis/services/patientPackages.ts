import api from '@/apis';
import { ID } from '@/apis/@types/common';
import {
  AdjustBalanceBody,
  CancelPackageBody,
  ExtendPackageBody,
  PackageSaleQuote,
  PackageSaleQuoteParams,
  PatientPackage,
  PatientPackageDetail,
  SellPackageBody,
} from '@/apis/@types/patientPackages';

const patientListTag = (patientId: ID) => ({
  type: 'PatientPackage' as const,
  id: `PATIENT-${patientId}`,
});

/** Packages bought by (or gifted to) patients: balances, ledger and staff actions. */
export const patientPackagesApi = api.injectEndpoints({
  endpoints: (build) => ({
    getPatientPackages: build.query<PatientPackage[], ID>({
      query: (patientId) => ({ url: `/patients/${patientId}/packages`, method: 'GET' }),
      providesTags: (_result, _error, patientId) => [patientListTag(patientId)],
    }),

    getPatientPackage: build.query<PatientPackageDetail, ID>({
      query: (id) => ({ url: `/patient-packages/${id}`, method: 'GET' }),
      providesTags: (_result, _error, id) => [{ type: 'PatientPackage', id }],
    }),

    getPackageSaleQuote: build.query<PackageSaleQuote, PackageSaleQuoteParams>({
      query: (params) => ({ url: '/patient-packages/quote', method: 'GET', params }),
      providesTags: (_result, _error, { packageId }) => [{ type: 'Package', id: packageId }],
    }),

    sellPackage: build.mutation<PatientPackageDetail, SellPackageBody>({
      query: (body) => ({ url: '/patient-packages', method: 'POST', body }),
      invalidatesTags: (_result, _error, { patientId }) => [
        patientListTag(patientId),
        { type: 'Package', id: 'LIST' },
      ],
    }),

    confirmPackagePayment: build.mutation<PatientPackageDetail, { id: ID; patientId: ID }>({
      query: ({ id }) => ({ url: `/patient-packages/${id}/confirm-payment`, method: 'POST' }),
      invalidatesTags: (_result, _error, { id, patientId }) => [
        { type: 'PatientPackage', id },
        patientListTag(patientId),
      ],
    }),

    adjustPackageBalance: build.mutation<
      PatientPackageDetail,
      { id: ID; patientId: ID; body: AdjustBalanceBody }
    >({
      query: ({ id, body }) => ({ url: `/patient-packages/${id}/adjust`, method: 'POST', body }),
      invalidatesTags: (_result, _error, { id, patientId }) => [
        { type: 'PatientPackage', id },
        patientListTag(patientId),
      ],
    }),

    extendPatientPackage: build.mutation<
      PatientPackageDetail,
      { id: ID; patientId: ID; body: ExtendPackageBody }
    >({
      query: ({ id, body }) => ({ url: `/patient-packages/${id}/extend`, method: 'POST', body }),
      invalidatesTags: (_result, _error, { id, patientId }) => [
        { type: 'PatientPackage', id },
        patientListTag(patientId),
      ],
    }),

    cancelPatientPackage: build.mutation<
      PatientPackageDetail,
      { id: ID; patientId: ID; body: CancelPackageBody }
    >({
      query: ({ id, body }) => ({ url: `/patient-packages/${id}/cancel`, method: 'POST', body }),
      invalidatesTags: (_result, _error, { id, patientId }) => [
        { type: 'PatientPackage', id },
        patientListTag(patientId),
      ],
    }),
  }),
});

export const {
  useGetPatientPackagesQuery,
  useGetPatientPackageQuery,
  useGetPackageSaleQuoteQuery,
  useSellPackageMutation,
  useConfirmPackagePaymentMutation,
  useAdjustPackageBalanceMutation,
  useExtendPatientPackageMutation,
  useCancelPatientPackageMutation,
} = patientPackagesApi;
