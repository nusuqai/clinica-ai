import { useMemo } from 'react';
import { t } from 'i18next';
import {
  useGetBranchOptionsQuery,
  useGetDoctorOptionsQuery,
  useGetServiceOptionsQuery,
  useGetTeamMemberOptionsQuery,
} from '@/apis/services/lookups';
import { SelectionItem } from '@/components/shared/ui/DropDown/types';
import { OTHER_SERVICE } from '../constants';

/** Dropdown options for the operation forms (services of kind OPERATION, surgeons, branches, team). */
export default function useOperationOptions({
  withOtherService = false,
  withCoordinators = false,
}: { withOtherService?: boolean; withCoordinators?: boolean } = {}) {
  const services = useGetServiceOptionsQuery({ kind: 'OPERATION' });
  const doctors = useGetDoctorOptionsQuery({ activeOnly: true });
  const branches = useGetBranchOptionsQuery();
  const members = useGetTeamMemberOptionsQuery(undefined, { skip: !withCoordinators });

  const serviceOptions = useMemo<SelectionItem[]>(() => {
    const items: SelectionItem[] = (services.data ?? []).map((service) => ({
      label: service.name,
      value: service.id,
    }));
    return withOtherService
      ? [...items, { label: t('OPS_OTHER_OPERATION'), value: OTHER_SERVICE }]
      : items;
  }, [services.data, withOtherService]);

  const doctorOptions = useMemo<SelectionItem[]>(
    () => [
      { label: t('OPS_NO_SURGEON'), value: '' },
      ...(doctors.data ?? []).map((doctor) => ({ label: doctor.fullName, value: doctor.id })),
    ],
    [doctors.data]
  );

  const branchOptions = useMemo<SelectionItem[]>(
    () => (branches.data ?? []).map((branch) => ({ label: branch.name, value: branch.id })),
    [branches.data]
  );

  const coordinatorOptions = useMemo<SelectionItem[]>(
    () => [
      { label: t('OPS_NO_COORDINATOR'), value: '' },
      ...(members.data ?? []).map((member) => ({ label: member.fullName, value: member.id })),
    ],
    [members.data]
  );

  return {
    services: services.data ?? [],
    serviceOptions,
    doctorOptions,
    branchOptions,
    coordinatorOptions,
    isLoadingServices: services.isLoading,
    isLoadingDoctors: doctors.isLoading,
    isLoadingBranches: branches.isLoading,
    isLoadingMembers: members.isLoading,
  };
}
