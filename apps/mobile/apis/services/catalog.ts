import api from '@/apis';
import {
  ApplyTemplateBody,
  ApplyTemplateResponse,
  CatalogTemplate,
  Category,
  CreateCategoryBody,
  GetServicesParams,
  Offer,
  OfferBody,
  Package,
  PackageBody,
  ReorderCategoriesBody,
  Service,
  ServiceBody,
  UpdateCategoryBody,
} from '@/apis/@types/catalog';
import { ID } from '@/apis/@types/common';
import { SuccessResponse } from '@/apis/@types/general';

const CATEGORY_LIST = { type: 'Category' as const, id: 'LIST' };
const SERVICE_LIST = { type: 'Service' as const, id: 'LIST' };
const PACKAGE_LIST = { type: 'Package' as const, id: 'LIST' };
const OFFER_LIST = { type: 'Offer' as const, id: 'LIST' };

/**
 * Catalog: categories, services, packages and offers. Writes also refresh the
 * shared option lists (lookups) through the plain `Category` / `Service` /
 * `Package` tags.
 */
export const catalogApi = api.injectEndpoints({
  endpoints: (build) => ({
    // ------------------------------------------------------------ categories
    getCategories: build.query<Category[], void>({
      query: () => ({ url: '/catalog/categories', method: 'GET' }),
      providesTags: [CATEGORY_LIST],
    }),

    createCategory: build.mutation<Category, CreateCategoryBody>({
      query: (body) => ({ url: '/catalog/categories', method: 'POST', body }),
      invalidatesTags: [CATEGORY_LIST, 'Category'],
    }),

    updateCategory: build.mutation<Category, { id: ID; body: UpdateCategoryBody }>({
      query: ({ id, body }) => ({ url: `/catalog/categories/${id}`, method: 'PATCH', body }),
      invalidatesTags: [CATEGORY_LIST, 'Category', SERVICE_LIST, PACKAGE_LIST],
    }),

    reorderCategories: build.mutation<SuccessResponse, ReorderCategoriesBody>({
      query: (body) => ({ url: '/catalog/categories/order', method: 'PUT', body }),
      invalidatesTags: [CATEGORY_LIST, 'Category'],
    }),

    deleteCategory: build.mutation<SuccessResponse, ID>({
      query: (id) => ({ url: `/catalog/categories/${id}`, method: 'DELETE' }),
      invalidatesTags: [CATEGORY_LIST, 'Category'],
    }),

    // -------------------------------------------------------------- services
    getServices: build.query<Service[], GetServicesParams | void>({
      query: (params) => ({ url: '/catalog/services', method: 'GET', params: params ?? undefined }),
      providesTags: [SERVICE_LIST],
    }),

    getService: build.query<Service, ID>({
      query: (id) => ({ url: `/catalog/services/${id}`, method: 'GET' }),
      providesTags: (_result, _error, id) => [{ type: 'Service', id }],
    }),

    createService: build.mutation<Service, ServiceBody>({
      query: (body) => ({ url: '/catalog/services', method: 'POST', body }),
      invalidatesTags: [SERVICE_LIST, CATEGORY_LIST, 'Service', 'DoctorService'],
    }),

    updateService: build.mutation<Service, { id: ID; body: ServiceBody }>({
      query: ({ id, body }) => ({ url: `/catalog/services/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Service', id },
        SERVICE_LIST,
        CATEGORY_LIST,
        'Service',
        'DoctorService',
      ],
    }),

    setServiceActive: build.mutation<Service, { id: ID; isActive: boolean }>({
      query: ({ id, isActive }) => ({
        url: `/catalog/services/${id}/active`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Service', id },
        SERVICE_LIST,
        'Service',
      ],
    }),

    deleteService: build.mutation<SuccessResponse, ID>({
      query: (id) => ({ url: `/catalog/services/${id}`, method: 'DELETE' }),
      invalidatesTags: [SERVICE_LIST, CATEGORY_LIST, 'Service', 'DoctorService'],
    }),

    // ------------------------------------------------------------- templates
    getCatalogTemplates: build.query<CatalogTemplate[], void>({
      query: () => ({ url: '/catalog/templates', method: 'GET' }),
      providesTags: [SERVICE_LIST],
    }),

    applyCatalogTemplate: build.mutation<ApplyTemplateResponse, ApplyTemplateBody>({
      query: (body) => ({ url: '/catalog/templates/apply', method: 'POST', body }),
      invalidatesTags: [SERVICE_LIST, CATEGORY_LIST, 'Service', 'Category'],
    }),

    // -------------------------------------------------------------- packages
    getPackages: build.query<Package[], void>({
      query: () => ({ url: '/catalog/packages', method: 'GET' }),
      providesTags: [PACKAGE_LIST],
    }),

    getPackage: build.query<Package, ID>({
      query: (id) => ({ url: `/catalog/packages/${id}`, method: 'GET' }),
      providesTags: (_result, _error, id) => [{ type: 'Package', id }],
    }),

    createPackage: build.mutation<Package, PackageBody>({
      query: (body) => ({ url: '/catalog/packages', method: 'POST', body }),
      invalidatesTags: [PACKAGE_LIST, CATEGORY_LIST, 'Package'],
    }),

    updatePackage: build.mutation<Package, { id: ID; body: PackageBody }>({
      query: ({ id, body }) => ({ url: `/catalog/packages/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Package', id },
        PACKAGE_LIST,
        CATEGORY_LIST,
        'Package',
      ],
    }),

    setPackageActive: build.mutation<Package, { id: ID; isActive: boolean }>({
      query: ({ id, isActive }) => ({
        url: `/catalog/packages/${id}/active`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Package', id },
        PACKAGE_LIST,
        'Package',
      ],
    }),

    deletePackage: build.mutation<SuccessResponse, ID>({
      query: (id) => ({ url: `/catalog/packages/${id}`, method: 'DELETE' }),
      invalidatesTags: [PACKAGE_LIST, CATEGORY_LIST, 'Package'],
    }),

    // ---------------------------------------------------------------- offers
    getOffers: build.query<Offer[], void>({
      query: () => ({ url: '/catalog/offers', method: 'GET' }),
      providesTags: [OFFER_LIST],
    }),

    getOffer: build.query<Offer, ID>({
      query: (id) => ({ url: `/catalog/offers/${id}`, method: 'GET' }),
      providesTags: (_result, _error, id) => [{ type: 'Offer', id }],
    }),

    createOffer: build.mutation<Offer, OfferBody>({
      query: (body) => ({ url: '/catalog/offers', method: 'POST', body }),
      invalidatesTags: [OFFER_LIST],
    }),

    updateOffer: build.mutation<Offer, { id: ID; body: OfferBody }>({
      query: ({ id, body }) => ({ url: `/catalog/offers/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Offer', id }, OFFER_LIST],
    }),

    /** Pause (false) or resume (true). */
    setOfferActive: build.mutation<Offer, { id: ID; isActive: boolean }>({
      query: ({ id, isActive }) => ({
        url: `/catalog/offers/${id}/active`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Offer', id }, OFFER_LIST],
    }),

    /** Creates a paused copy. */
    duplicateOffer: build.mutation<Offer, ID>({
      query: (id) => ({ url: `/catalog/offers/${id}/duplicate`, method: 'POST' }),
      invalidatesTags: [OFFER_LIST],
    }),

    deleteOffer: build.mutation<SuccessResponse, ID>({
      query: (id) => ({ url: `/catalog/offers/${id}`, method: 'DELETE' }),
      invalidatesTags: [OFFER_LIST],
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useReorderCategoriesMutation,
  useDeleteCategoryMutation,
  useGetServicesQuery,
  useGetServiceQuery,
  useCreateServiceMutation,
  useUpdateServiceMutation,
  useSetServiceActiveMutation,
  useDeleteServiceMutation,
  useGetCatalogTemplatesQuery,
  useApplyCatalogTemplateMutation,
  useGetPackagesQuery,
  useGetPackageQuery,
  useCreatePackageMutation,
  useUpdatePackageMutation,
  useSetPackageActiveMutation,
  useDeletePackageMutation,
  useGetOffersQuery,
  useGetOfferQuery,
  useCreateOfferMutation,
  useUpdateOfferMutation,
  useSetOfferActiveMutation,
  useDuplicateOfferMutation,
  useDeleteOfferMutation,
} = catalogApi;
